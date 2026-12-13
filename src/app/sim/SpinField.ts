import { DISPLAY, STAMP, STEP, VERTEX } from "./shaders";

/** Material constants in reduced units (exchange J = 1). */
const DMI = 0.34;
const ANISO = 0.02;
const ALPHA = 0.3;
const BETA = 0.1;
const DT = 0.1;
const STEPS_PER_FRAME = 14;
const MAX_STAMPS = 32;
const MAX_QUIET = 14;
/** Natural field scale of a chiral magnet, D²/J. The slider is in these units. */
const FIELD_UNIT = DMI * DMI;

export const FIELD_MIN = 0;
export const FIELD_MAX = 1.5;
export const FIELD_DEFAULT = 0.55;

type Program = { program: WebGLProgram; loc: (name: string) => WebGLUniformLocation | null };
type Target = { texture: WebGLTexture; fbo: WebGLFramebuffer };
export type QuietRect = { left: number; top: number; right: number; bottom: number };

/**
 * A small micromagnetic solver that runs on the GPU and paints the
 * magnetisation into a canvas. It is a reduced-unit lattice model for
 * illustration, not a substitute for the MuMax3 results on the page.
 */
export class SpinField {
  /** Called a few times a second with the topological charge of the film. */
  onCharge: (q: number) => void = () => {};

  private gl: WebGL2RenderingContext;
  private step: Program;
  private stamp: Program;
  private display: Program;
  private targets: Target[] = [];
  private cols = 0;
  private rows = 0;
  private cssWidth = 0;
  private cssHeight = 0;
  private cell = 6;

  private field = FIELD_DEFAULT;
  private quiet = new Float32Array(MAX_QUIET * 4);
  private quietCount = 0;
  private up: [number, number, number] = [1, 1, 1];
  private down: [number, number, number] = [0, 0, 0];
  private hueOffset = 0;

  private pointer = { x: -1e3, y: -1e3, px: 0, py: 0, t: 0 };
  private push = { x: 0, y: 0 };
  private pending: { x: number; y: number; r: number; at: number }[] = [];

  private raf = 0;
  private playing = false;
  private still: boolean;
  private settleFrames = 0;
  private frame = 0;
  private lastTime = 0;
  private lastRead = 0;
  private slowness = 16.7;
  private pbo: WebGLBuffer | null = null;
  private fence: WebGLSync | null = null;
  private readback = new Float32Array(0);
  private disposed = false;

  static create(canvas: HTMLCanvasElement, still: boolean): SpinField | null {
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) return null;
    try {
      return new SpinField(canvas, gl, still);
    } catch {
      return null;
    }
  }

  private constructor(private canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, still: boolean) {
    this.gl = gl;
    this.still = still;
    this.step = this.compile(STEP);
    this.stamp = this.compile(STAMP);
    this.display = this.compile(DISPLAY);
    gl.bindVertexArray(gl.createVertexArray());

    // Some phone GPUs advertise float render targets they cannot complete.
    this.cols = this.rows = 4;
    this.allocate();
    const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    this.cols = this.rows = 0;
    if (!complete) throw new Error("Float render targets unsupported");
  }

  // ---- public controls -----------------------------------------------------

  /** Sizes the film to the canvas. Returns true when the grid was rebuilt. */
  resize(width: number, height: number): boolean {
    if (width < 1 || height < 1) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.cssWidth = width;
    this.cssHeight = height;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.cell = width < 640 ? 4 : width > 1700 ? 6 : 5;

    const cols = Math.ceil(width / this.cell);
    const rows = Math.ceil(height / this.cell);
    if (cols === this.cols && rows === this.rows) return false;
    this.cols = cols;
    this.rows = rows;
    this.allocate();
    return true;
  }

  setQuiet(rects: QuietRect[]) {
    this.quietCount = Math.min(rects.length, MAX_QUIET);
    rects.slice(0, MAX_QUIET).forEach((r, i) => {
      this.quiet.set(
        [
          r.left / this.cell,
          (this.cssHeight - r.bottom) / this.cell,
          r.right / this.cell,
          (this.cssHeight - r.top) / this.cell,
        ],
        i * 4
      );
    });
  }

  setField(value: number) {
    this.field = value;
    this.settle(240);
  }

  setColors(up: string, down: string, reversed: boolean) {
    this.up = hexToLinear(up);
    this.down = hexToLinear(down);
    // Flipping the film (m → −m) also rotates the in-plane angle by 180°.
    this.hueOffset = reversed ? Math.PI : 0;
    this.draw();
  }

  /** Saturate the film, then nucleate skyrmions across the free area. */
  nucleate(animated: boolean) {
    this.writeStamps([], true);
    const spots = this.scatter();
    const now = performance.now();
    const spread = animated && !this.still ? 1500 : 0;
    this.pending = spots.map((s) => ({
      ...s,
      at: now + spread * (0.25 * Math.random() + 0.75 * (1 - s.x / this.cols)),
    }));
    if (this.still) {
      this.flushPending(Infinity);
      for (let i = 0; i < 500; i++) this.advance();
      this.draw();
    }
    this.settle(60);
  }

  /** Nucleates a skyrmion at a canvas position, or erases the one already there. */
  toggleAt(x: number, y: number) {
    if (this.targets.length === 0) return;
    const cx = x / this.cell;
    const cy = (this.cssHeight - y) / this.cell;
    if (this.isQuiet(cx, cy, 7)) return;
    const { gl } = this;
    const m = new Float32Array(4);
    const px = Math.min(Math.max(Math.floor(cx), 0), this.cols - 1);
    const py = Math.min(Math.max(Math.floor(cy), 0), this.rows - 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[0].fbo);
    gl.readPixels(px, py, 1, 1, gl.RGBA, gl.FLOAT, m);
    // The stamp is kept small so it fits between neighbours, then relaxes.
    this.writeStamps([{ x: cx, y: cy, r: m[2] < 0 ? -9 : 6.5 }], false);
    this.settle(180);
  }

  movePointer(x: number, y: number) {
    const now = performance.now();
    const cx = x / this.cell;
    const cy = (this.cssHeight - y) / this.cell;
    const dt = Math.max(now - this.pointer.t, 8);
    if (now - this.pointer.t < 120) {
      // Pointer speed in cells per simulation time unit, capped for stability.
      const perUnit = (1000 / 60 / (STEPS_PER_FRAME * DT)) * 0.9;
      const vx = ((cx - this.pointer.x) / dt) * perUnit;
      const vy = ((cy - this.pointer.y) / dt) * perUnit;
      const speed = Math.hypot(vx, vy);
      const k = speed > 0.7 ? 0.7 / speed : 1;
      this.push.x += (vx * k - this.push.x) * 0.4;
      this.push.y += (vy * k - this.push.y) * 0.4;
    }
    this.pointer = { x: cx, y: cy, px: x, py: y, t: now };
    if (this.still) this.settle(30);
  }

  play() {
    if (this.playing || this.disposed) return;
    this.playing = true;
    this.lastTime = 0;
    this.schedule();
  }

  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  dispose() {
    this.disposed = true;
    this.pause();
    this.targets.forEach((t) => {
      this.gl.deleteTexture(t.texture);
      this.gl.deleteFramebuffer(t.fbo);
    });
    this.targets = [];
    if (this.pbo) this.gl.deleteBuffer(this.pbo);
    if (this.fence) this.gl.deleteSync(this.fence);
    [this.step, this.stamp, this.display].forEach((p) => this.gl.deleteProgram(p.program));
  }

  // ---- main loop -----------------------------------------------------------

  /** With reduced motion the film only moves for a moment after an input. */
  private settle(frames: number) {
    this.settleFrames = Math.max(this.settleFrames, frames);
    if (this.playing) this.schedule();
  }

  private schedule() {
    if (!this.raf && this.playing) this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    if (!this.playing || this.targets.length === 0) return;

    // Keep simulation speed independent of the display refresh rate.
    const elapsed = this.lastTime ? Math.min(now - this.lastTime, 34) : 16.7;
    this.lastTime = now;
    // Slower devices get a slower film rather than a stuttering page.
    this.slowness += (elapsed - this.slowness) * 0.05;
    const effort = this.slowness > 26 ? 0.4 : 1;
    const steps = Math.max(1, Math.round((elapsed / 16.7) * STEPS_PER_FRAME * effort));

    this.flushPending(now);
    for (let i = 0; i < steps; i++) this.advance();
    this.push.x *= 0.9;
    this.push.y *= 0.9;
    this.draw();
    this.measure(now);

    if (this.still && --this.settleFrames <= 0 && this.pending.length === 0 && !this.fence) return;
    this.schedule();
  };

  private flushPending(now: number) {
    const due = this.pending.filter((p) => p.at <= now);
    if (due.length === 0) return;
    this.pending = this.pending.filter((p) => p.at > now);
    for (let i = 0; i < due.length; i += MAX_STAMPS) this.writeStamps(due.slice(i, i + MAX_STAMPS), false);
  }

  private advance() {
    const { gl, step } = this;
    const [a, b, c] = this.targets;
    this.frame = (this.frame + 1) % 4096;
    gl.useProgram(step.program);
    gl.viewport(0, 0, this.cols, this.rows);
    gl.uniform1i(step.loc("uBase"), 0);
    gl.uniform1i(step.loc("uEval"), 1);
    gl.uniform2i(step.loc("uSize"), this.cols, this.rows);
    gl.uniform1f(step.loc("uField"), this.field * FIELD_UNIT);
    gl.uniform1f(step.loc("uDmi"), DMI);
    gl.uniform1f(step.loc("uAniso"), ANISO);
    gl.uniform1f(step.loc("uAlpha"), ALPHA);
    gl.uniform1f(step.loc("uBeta"), BETA);
    gl.uniform2f(step.loc("uDrift"), this.still ? 0 : -0.022, this.still ? 0 : 0.008);
    gl.uniform2f(step.loc("uPointer"), this.pointer.x, this.pointer.y);
    gl.uniform2f(step.loc("uPush"), this.push.x, this.push.y);
    gl.uniform1f(step.loc("uPushRadius"), 13);
    gl.uniform1f(step.loc("uNoise"), 0.05);
    gl.uniform1f(step.loc("uSeed"), this.frame);
    gl.uniform1i(step.loc("uQuietCount"), this.quietCount);
    gl.uniform4fv(step.loc("uQuiet"), this.quiet);

    // Explicit midpoint: half step into b, full step from b's torque into c.
    this.bind(0, a.texture);
    this.bind(1, a.texture);
    gl.uniform1f(step.loc("uDt"), DT / 2);
    this.renderTo(b.fbo);
    this.bind(1, b.texture);
    gl.uniform1f(step.loc("uDt"), DT);
    this.renderTo(c.fbo);
    this.targets = [c, b, a];
  }

  private writeStamps(stamps: { x: number; y: number; r: number }[], clear: boolean) {
    if (this.targets.length === 0) return;
    const { gl, stamp } = this;
    const [a, b, c] = this.targets;
    const data = new Float32Array(MAX_STAMPS * 3);
    stamps.slice(0, MAX_STAMPS).forEach((s, i) => data.set([s.x, s.y, s.r], i * 3));
    gl.useProgram(stamp.program);
    gl.viewport(0, 0, this.cols, this.rows);
    gl.uniform1i(stamp.loc("uBase"), 0);
    gl.uniform2i(stamp.loc("uSize"), this.cols, this.rows);
    gl.uniform1i(stamp.loc("uClear"), clear ? 1 : 0);
    gl.uniform1i(stamp.loc("uCount"), Math.min(stamps.length, MAX_STAMPS));
    gl.uniform3fv(stamp.loc("uStamps"), data);
    this.bind(0, a.texture);
    this.renderTo(b.fbo);
    this.targets = [b, a, c];
  }

  private draw() {
    if (this.targets.length === 0) return;
    const { gl, display } = this;
    gl.useProgram(display.program);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform1i(display.loc("uM"), 0);
    gl.uniform2i(display.loc("uSize"), this.cols, this.rows);
    gl.uniform2f(
      display.loc("uCellsPerPixel"),
      this.cssWidth / this.cell / this.canvas.width,
      this.cssHeight / this.cell / this.canvas.height
    );
    gl.uniform3f(display.loc("uUp"), ...this.up);
    gl.uniform3f(display.loc("uDown"), ...this.down);
    gl.uniform1f(display.loc("uHueOffset"), this.hueOffset);
    this.bind(0, this.targets[0].texture);
    this.renderTo(null);
  }

  // ---- measurement ---------------------------------------------------------

  /** Reads the film back without stalling the GPU, then integrates its charge. */
  private measure(now: number) {
    const { gl } = this;
    if (this.fence) {
      const state = gl.clientWaitSync(this.fence, 0, 0);
      if (state === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(this.fence);
      this.fence = null;
      if (state === gl.WAIT_FAILED) return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, this.readback);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      this.onCharge(topologicalCharge(this.readback, this.cols, this.rows));
      return;
    }
    if (now - this.lastRead < 350) return;
    this.lastRead = now;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.targets[0].fbo);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo);
    gl.bufferData(gl.PIXEL_PACK_BUFFER, this.readback.byteLength, gl.STREAM_READ);
    gl.readPixels(0, 0, this.cols, this.rows, gl.RGBA, gl.FLOAT, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  // ---- helpers -------------------------------------------------------------

  private isQuiet(x: number, y: number, margin: number) {
    for (let i = 0; i < this.quietCount; i++) {
      const [x0, y0, x1, y1] = this.quiet.subarray(i * 4, i * 4 + 4);
      if (x > x0 - margin && x < x1 + margin && y > y0 - margin && y < y1 + margin) return true;
    }
    return false;
  }

  /** Blue-noise scatter of nucleation sites over the area without text. */
  private scatter() {
    const spacing = 17;
    const spots: { x: number; y: number; r: number }[] = [];
    const target = this.cols * this.rows;
    for (let i = 0; i < target && i < 9000; i++) {
      const x = Math.random() * this.cols;
      const y = Math.random() * this.rows;
      if (this.isQuiet(x, y, 10)) continue;
      const clash = spots.some((s) => {
        const dx = Math.abs(s.x - x);
        const dy = Math.abs(s.y - y);
        return Math.hypot(Math.min(dx, this.cols - dx), Math.min(dy, this.rows - dy)) < spacing;
      });
      if (!clash) spots.push({ x, y, r: 8 + Math.random() * 3.5 });
    }
    return spots;
  }

  private allocate() {
    const { gl } = this;
    this.targets.forEach((t) => {
      gl.deleteTexture(t.texture);
      gl.deleteFramebuffer(t.fbo);
    });
    this.targets = [0, 1, 2].map(() => {
      const texture = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, this.cols, this.rows);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, fbo };
    });

    if (this.fence) gl.deleteSync(this.fence);
    this.fence = null;
    if (this.pbo) gl.deleteBuffer(this.pbo);
    this.readback = new Float32Array(this.cols * this.rows * 4);
    this.pbo = gl.createBuffer();
  }

  private bind(unit: number, texture: WebGLTexture) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  private renderTo(fbo: WebGLFramebuffer | null) {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, fbo);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }

  private compile(fragment: string): Program {
    const { gl } = this;
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) ?? "Shader link failed");
    }
    const cache = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      loc: (name) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name));
        return cache.get(name)!;
      },
    };
  }
}

/**
 * Berg–Lüscher lattice charge: the signed solid angle of every spin triangle,
 * summed and divided by 4π. On a periodic lattice this is an exact integer.
 */
export function topologicalCharge(m: Float32Array, cols: number, rows: number): number {
  let total = 0;
  const solidAngle = (a: number, b: number, c: number) => {
    const ax = m[a], ay = m[a + 1], az = m[a + 2];
    const bx = m[b], by = m[b + 1], bz = m[b + 2];
    const cx = m[c], cy = m[c + 1], cz = m[c + 2];
    const triple = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    const denom = 1 + (ax * bx + ay * by + az * bz) + (bx * cx + by * cy + bz * cz) + (cx * ax + cy * ay + cz * az);
    return 2 * Math.atan2(triple, denom);
  };
  for (let y = 0; y < rows; y++) {
    const up = ((y + 1) % rows) * cols;
    for (let x = 0; x < cols; x++) {
      const x1 = (x + 1) % cols;
      const i00 = (y * cols + x) * 4;
      const i10 = (y * cols + x1) * 4;
      const i11 = (up + x1) * 4;
      const i01 = (up + x) * 4;
      total += solidAngle(i00, i10, i11) + solidAngle(i00, i11, i01);
    }
  }
  return Math.round(total / (4 * Math.PI));
}

function hexToLinear(hex: string): [number, number, number] {
  const n = parseInt(hex.trim().slice(1), 16);
  return [16, 8, 0].map((shift) => {
    const c = ((n >> shift) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
}
