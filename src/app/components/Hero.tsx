import { useCallback, useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useContent } from "../content/useContent";
import { useTheme } from "../hooks/useTheme";
import { EXTERNAL, safeUrl } from "../lib/links";
import { Formula } from "../lib/text";
import { FIELD_DEFAULT, FIELD_MAX, FIELD_MIN, SpinField } from "../sim/SpinField";

const COLORS = {
  light: { up: "#ffffff", down: "#0a0a0a" },
  dark: { up: "#0a0a0b", down: "#f4f4f2" },
};

/**
 * Opening view: a live magnetic film filling the screen. Every element marked
 * data-quiet (here and in the navigation) is measured and handed to the
 * simulation as a region skyrmions cannot enter, so they flow around the text.
 */
export default function Hero() {
  const { hero, site } = useContent();
  const { theme } = useTheme();
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<SpinField | null>(null);
  const pausedRef = useRef(false);
  const [available, setAvailable] = useState(true);
  const [paused, setPaused] = useState(false);
  const [field, setField] = useState(FIELD_DEFAULT);
  const [charge, setCharge] = useState<number | null>(null);
  const fieldId = useId();
  const cvUrl = safeUrl(hero.cvUrl);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sim = SpinField.create(canvas, still);
    if (!sim) {
      setAvailable(false);
      return;
    }
    simRef.current = sim;
    sim.onCharge = setCharge;

    const measure = () => {
      const frame = root.getBoundingClientRect();
      const pad = 12;
      const rects = [...document.querySelectorAll<HTMLElement>("[data-quiet]")]
        .map((el) => {
          const r = el.getBoundingClientRect();
          // The navigation is fixed, so its place in the film is its place
          // on screen before any scrolling.
          const top = root.contains(el) ? frame.top : 0;
          return { left: r.left - pad, right: r.right + pad, top: r.top - top - pad, bottom: r.bottom - top + pad };
        })
        .filter((r) => r.right - r.left > 2 * pad);
      sim.setQuiet(rects);
    };

    const layout = (first: boolean) => {
      const rebuilt = sim.resize(root.clientWidth, root.clientHeight);
      measure();
      if (rebuilt) sim.nucleate(first);
    };

    let visible = true;
    const sync = () => (visible && !document.hidden && !pausedRef.current ? sim.play() : sim.pause());

    let cancelled = false;
    let timer = 0;
    let resizeObserver: ResizeObserver | undefined;
    // Text must have its final width before the film is shaped around it.
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (cancelled) return;
      layout(true);
      sync();
      resizeObserver = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = window.setTimeout(() => layout(false), 150);
      });
      resizeObserver.observe(root);
    });

    const onLost = (e: Event) => {
      e.preventDefault();
      sim.pause();
      setAvailable(false);
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    intersection.observe(root);
    document.addEventListener("visibilitychange", sync);
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      resizeObserver?.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", sync);
      canvas.removeEventListener("webglcontextlost", onLost);
      sim.dispose();
      simRef.current = null;
    };
  }, []);

  useEffect(() => {
    const { up, down } = COLORS[theme];
    simRef.current?.setColors(up, down, theme === "dark");
  }, [theme]);

  const position = useCallback((e: PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect();
    return [e.clientX - box.left, e.clientY - box.top] as const;
  }, []);

  const togglePaused = () => {
    const next = !paused;
    pausedRef.current = next;
    setPaused(next);
    if (next) simRef.current?.pause();
    else simRef.current?.play();
  };

  const restart = () => {
    simRef.current?.setField(FIELD_DEFAULT);
    setField(FIELD_DEFAULT);
    if (paused) togglePaused();
    simRef.current?.nucleate(true);
  };

  // Reversing the film (dark theme) reverses the sign of its charge.
  const shownCharge = charge === null ? null : theme === "dark" ? -charge : charge;

  return (
    <header id="top" ref={rootRef} className="relative flex min-h-[100svh] flex-col overflow-hidden border-b border-line">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full touch-pan-y ${available ? "cursor-crosshair" : "hidden"}`}
        onPointerMove={(e) => simRef.current?.movePointer(...position(e))}
        onClick={(e) => simRef.current?.toggleAt(...position(e as unknown as PointerEvent))}
      />

      <div className="wrap pointer-events-none relative flex flex-1 flex-col pb-8 pt-24 md:pt-28">
        <h1 id="name" className="text-[clamp(3.25rem,9.2vw,8.75rem)] font-semibold leading-[0.9] tracking-[-0.045em]">
          {site.name.split(" ").map((word) => (
            <span key={word} data-quiet className="block w-fit">
              {word}{" "}
            </span>
          ))}
        </h1>

        <div className="mt-auto pt-[clamp(9rem,26svh,17rem)] md:pt-10">
          <p data-quiet className="w-fit max-w-[25rem] text-xl font-medium leading-snug tracking-[-0.01em] md:text-[1.375rem]">
            <Formula>{hero.headline}</Formula>
          </p>
          <div data-quiet className="pointer-events-auto mt-6 flex w-fit flex-wrap gap-3">
            <a href="#research" className="button">
              See the research
            </a>
            {cvUrl && (
              <a href={cvUrl} {...EXTERNAL} className="button button-quiet">
                Open CV
              </a>
            )}
          </div>
        </div>

        {available && (
          <div
            data-quiet
            role="group"
            aria-label="Simulation controls"
            className="pointer-events-auto mt-8 grid gap-x-10 gap-y-4 text-sm md:mt-10 md:grid-cols-[15rem_auto] md:items-end md:justify-between lg:mt-14 lg:grid-cols-[minmax(0,1fr)_15rem_auto]"
          >
            <p className="max-w-[34rem] leading-relaxed text-ink-soft max-lg:order-last md:max-lg:col-span-2">
              This background is a magnetic film, solved live on your graphics card. Each disc is a skyrmion.{" "}
              <span className="pointer-coarse:hidden">
                Click to add or remove one, or sweep the pointer to push them with a current.
              </span>
              <span className="hidden pointer-coarse:inline">
                Tap to add or remove one, or swipe sideways to push them with a current.
              </span>{" "}
              A simplified model, for illustration.
            </p>

            <div>
              <label htmlFor={fieldId} className="flex justify-between text-sm font-medium">
                <span>Magnetic field</span>
                <span className="tabular-nums text-ink-soft">
                  {field.toFixed(2)} D<sup className="text-[0.7em] leading-none">2</sup>/J
                </span>
              </label>
              <input
                id={fieldId}
                type="range"
                className="field-slider"
                min={FIELD_MIN}
                max={FIELD_MAX}
                step={0.01}
                value={field}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setField(value);
                  simRef.current?.setField(value);
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <p className="min-w-[9.5rem] leading-tight">
                <span className="block text-ink-soft">Topological charge</span>
                <output className="text-2xl font-semibold tabular-nums tracking-tight">
                  {shownCharge === null ? "0" : String(shownCharge).replace("-", "−")}
                </output>
              </p>
              <div className="-mr-2 flex">
                <button type="button" className="icon-button" onClick={togglePaused} aria-label={paused ? "Play simulation" : "Pause simulation"}>
                  {paused ? <Play className="h-[1.15rem] w-[1.15rem]" /> : <Pause className="h-[1.15rem] w-[1.15rem]" />}
                </button>
                <button type="button" className="icon-button" onClick={restart} aria-label="Restart simulation">
                  <RotateCcw className="h-[1.15rem] w-[1.15rem]" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
