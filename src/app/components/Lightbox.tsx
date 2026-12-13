import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Play, X } from "lucide-react";
import type { ImageRef } from "../content/schema";
import { mediaUrl } from "../content/useContent";
import { Formula } from "../lib/text";
import FullScreen, { closeFullScreen } from "./FullScreen";

export type Plate = {
  src: string;
  alt: string;
  caption: string;
  /** Present for recordings; `src` is then the still frame. */
  video?: string;
  /** Low-resolution solver output that should scale without blurring. */
  pixelated?: boolean;
};

export const toPlate = (image: ImageRef, title: string): Plate => ({
  src: mediaUrl(image.src),
  alt: image.alt || title,
  caption: image.alt || title,
  video: image.video && mediaUrl(image.video),
});

/** Marks a still frame that opens a recording. Its parent has to be positioned. */
export function RecordingMark({ compact = false }: { compact?: boolean }) {
  return (
    <span
      className={`absolute flex items-center gap-1.5 rounded-full bg-black text-sm font-medium text-white ${
        compact ? "bottom-2 left-2 p-1.5" : "bottom-3 left-3 px-3 py-1.5"
      }`}
    >
      <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
      <span className={compact ? "sr-only" : ""}>Play recording</span>
    </span>
  );
}

/** Full-screen viewer for a set of figures. */
export function useLightbox(plates: Plate[]): { open: (index: number) => void; viewer: ReactNode } {
  const [index, setIndex] = useState<number | null>(null);
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);

  const go = useCallback(
    (delta: number) => setIndex((i) => (i === null ? i : (i + delta + plates.length) % plates.length)),
    [plates.length]
  );

  const plate = index === null ? null : plates[index];

  // Fetch the neighbours early, so stepping through does not wait for each one.
  useEffect(() => {
    if (index === null) return;
    for (const near of [index + 1, index - 1 + plates.length]) {
      const { src, video } = plates[near % plates.length];
      if (!video) new Image().src = src;
    }
  }, [index]);

  const viewer = plate && (
    <FullScreen
      label={plate.alt}
      onClose={() => setIndex(null)}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLVideoElement) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      <div className="wrap flex h-14 w-full flex-shrink-0 items-center justify-between">
        <p className="text-sm tabular-nums text-ink-soft">
          {index! + 1} of {plates.length}
        </p>
        <div className="-mr-3 flex">
          {plates.length > 1 && (
            <>
              <button type="button" className="icon-button" onClick={() => go(-1)} aria-label="Previous image">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button type="button" className="icon-button" onClick={() => go(1)} aria-label="Next image">
                <ArrowRight className="h-5 w-5" />
              </button>
            </>
          )}
          <button type="button" className="icon-button" onClick={closeFullScreen} aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 items-center justify-center px-4 md:px-10"
        onClick={(e) => e.target === e.currentTarget && closeFullScreen(e)}
        onTouchStart={(e) => {
          // Two fingers are zooming, and the video has its own gestures.
          const single = e.touches.length === 1 && !(e.target instanceof HTMLVideoElement);
          swipeFrom.current = single ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
        }}
        onTouchEnd={(e) => {
          const from = swipeFrom.current;
          swipeFrom.current = null;
          if (!from || e.touches.length > 0 || (window.visualViewport?.scale ?? 1) > 1.05) return;
          const dx = e.changedTouches[0].clientX - from.x;
          const dy = e.changedTouches[0].clientY - from.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(dy)) go(dx < 0 ? 1 : -1);
        }}
      >
        {plate.video ? (
          <video
            key={plate.video}
            src={plate.video}
            poster={plate.src}
            aria-label={plate.alt}
            controls
            autoPlay
            loop
            muted
            playsInline
            className="max-h-full w-full object-contain md:h-full md:w-auto md:max-w-full"
          />
        ) : (
          <img
            key={plate.src}
            src={plate.src}
            alt={plate.alt}
            className={`max-h-full max-w-full object-contain ${
              plate.pixelated ? "h-full max-h-[36rem] [image-rendering:pixelated]" : ""
            }`}
          />
        )}
      </div>

      <p className="wrap w-full flex-shrink-0 py-5 text-sm leading-relaxed">
        <span className="block max-w-[44rem]">
          <Formula>{plate.caption}</Formula>
        </span>
      </p>
    </FullScreen>
  );

  return { open: setIndex, viewer };
}
