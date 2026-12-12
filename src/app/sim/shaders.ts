export const VERTEX = `#version 300 es
void main() {
  // One oversized triangle covering the viewport; no vertex buffer needed.
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/**
 * One evaluation of the Landau–Lifshitz–Gilbert equation with Zhang–Li
 * spin-transfer torque, on a square lattice in reduced units (J = 1, γ = 1):
 *
 *   H = Σ m_j  +  interfacial DMI  +  2K m_z ẑ  +  B ẑ
 *   (1+α²) ṁ = −m×H − α m×(m×H) − (1+αβ)(u·∇)m + (β−α) m×(u·∇)m
 *
 * The caller runs it twice per time step (explicit midpoint), renormalising
 * |m| = 1 after each half.
 */
export const STEP = `#version 300 es
precision highp float;
precision highp sampler2D;

const int MAX_QUIET = 14;

uniform sampler2D uBase;   // m at the start of the step
uniform sampler2D uEval;   // m at which the torque is evaluated
uniform ivec2 uSize;
uniform float uDt;
uniform float uField;
uniform float uDmi;
uniform float uAniso;
uniform float uAlpha;
uniform float uBeta;
uniform vec2 uDrift;
uniform vec2 uPointer;     // cells
uniform vec2 uPush;        // local current under the pointer
uniform float uPushRadius;
uniform float uNoise;
uniform float uSeed;
uniform int uQuietCount;
uniform vec4 uQuiet[MAX_QUIET]; // x0, y0, x1, y1 in cells

out vec4 outM;

vec3 spin(ivec2 p) {
  return texelFetch(uEval, (p + uSize) % uSize, 0).xyz;
}

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 c = vec2(p) + 0.5;

  vec3 m = spin(p);
  vec3 r = spin(p + ivec2(1, 0));
  vec3 l = spin(p - ivec2(1, 0));
  vec3 u = spin(p + ivec2(0, 1));
  vec3 d = spin(p - ivec2(0, 1));

  vec3 h = r + l + u + d;
  h += uDmi * vec3(l.z - r.z, d.z - u.z, r.x - l.x + u.y - d.y);
  h.z += 2.0 * uAniso * m.z + uField;

  // Text sits on regions with a strong local field. Skyrmions cannot enter
  // them, so the copy always stays on a uniformly magnetised background.
  float quiet = 0.0;
  for (int i = 0; i < uQuietCount; i++) {
    vec4 q = uQuiet[i];
    vec2 outside = max(max(q.xy - c, c - q.zw), 0.0);
    quiet = max(quiet, 1.0 - smoothstep(0.0, 5.0, length(outside)));
  }
  h.z += 0.5 * quiet;

  if (uNoise > 0.0) {
    h += uNoise * (vec3(hash(vec3(c, uSeed)), hash(vec3(c, uSeed + 17.0)), hash(vec3(c, uSeed + 41.0))) - 0.5);
  }

  vec2 away = c - uPointer;
  vec2 j = uDrift + uPush * exp(-dot(away, away) / (uPushRadius * uPushRadius));
  vec3 adv = 0.5 * (j.x * (r - l) + j.y * (u - d));

  vec3 mxh = cross(m, h);
  vec3 dm = -mxh - uAlpha * cross(m, mxh)
    - (1.0 + uAlpha * uBeta) * adv
    + (uBeta - uAlpha) * cross(m, adv);
  dm /= 1.0 + uAlpha * uAlpha;

  vec3 base = texelFetch(uBase, p, 0).xyz;
  outM = vec4(normalize(base + uDt * dm), 1.0);
}`;

/** Writes Néel skyrmions (or a uniform state) into the magnetisation. */
export const STAMP = `#version 300 es
precision highp float;
precision highp sampler2D;

const int MAX_STAMPS = 32;

uniform sampler2D uBase;
uniform ivec2 uSize;
uniform bool uClear;
uniform int uCount;
uniform vec3 uStamps[MAX_STAMPS]; // x, y, radius in cells; a negative radius erases

out vec4 outM;

void main() {
  vec3 m = uClear ? vec3(0.0, 0.0, 1.0) : texelFetch(uBase, ivec2(gl_FragCoord.xy), 0).xyz;
  vec2 size = vec2(uSize);
  for (int i = 0; i < uCount; i++) {
    vec2 d = gl_FragCoord.xy - uStamps[i].xy;
    d -= size * round(d / size);
    float r = length(d);
    float R = abs(uStamps[i].z);
    if (r < R && uStamps[i].z < 0.0) {
      m = vec3(0.0, 0.0, 1.0);
    } else if (r < R) {
      float theta = 3.14159265 * (1.0 - r / R);
      vec2 dir = r > 1e-4 ? d / r : vec2(0.0);
      m = vec3(-dir * sin(theta), cos(theta));
    }
  }
  outM = vec4(normalize(m), 1.0);
}`;

/**
 * Same colour convention as MuMax3: lightness is m_z, hue is the in-plane
 * angle. Hue is taken around an OKLCH ring so no direction looks brighter
 * than another.
 */
export const DISPLAY = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform sampler2D uM;
uniform ivec2 uSize;
uniform vec2 uCellsPerPixel;
uniform vec3 uUp;    // colour of m_z = +1 (linear)
uniform vec3 uDown;  // colour of m_z = -1 (linear)
uniform float uHueOffset;

out vec4 outColor;

vec3 spin(ivec2 p) {
  return texelFetch(uM, (p + uSize) % uSize, 0).xyz;
}

vec3 oklch(float L, float C, float h) {
  float a = C * cos(h), b = C * sin(h);
  float l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  float m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  float s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  vec3 lms = vec3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);
  return mat3(4.0767416621, -1.2684380046, -0.0041960863,
              -3.3077115913, 2.6097574011, -0.7034186147,
              0.2309699292, -0.3413193965, 1.7076147010) * lms;
}

vec3 encode(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  // Quadratic B-spline over the 3×3 neighbourhood.
  vec2 x = gl_FragCoord.xy * uCellsPerPixel;
  vec2 cell = floor(x);
  vec2 f = x - cell - 0.5;
  vec2 w0 = 0.5 * (0.5 - f) * (0.5 - f);
  vec2 w1 = 0.75 - f * f;
  vec2 w2 = 0.5 * (0.5 + f) * (0.5 + f);
  ivec2 p = ivec2(cell);
  vec3 m =
    w0.y * (w0.x * spin(p + ivec2(-1, -1)) + w1.x * spin(p + ivec2(0, -1)) + w2.x * spin(p + ivec2(1, -1))) +
    w1.y * (w0.x * spin(p + ivec2(-1, 0)) + w1.x * spin(p) + w2.x * spin(p + ivec2(1, 0))) +
    w2.y * (w0.x * spin(p + ivec2(-1, 1)) + w1.x * spin(p + ivec2(0, 1)) + w2.x * spin(p + ivec2(1, 1)));
  m = normalize(m);

  // Steepen m_z so the walls read as a thin fringe, as they do at real scale.
  float s = tanh(6.5 * (m.z - 0.05));
  float wall = 1.0 - s * s;
  vec3 hue = oklch(0.68, 0.19, atan(m.y, m.x) + uHueOffset);
  vec3 col = mix(mix(uDown, uUp, 0.5 + 0.5 * s), hue, smoothstep(0.05, 0.9, wall));
  outColor = vec4(encode(col), 1.0);
}`;
