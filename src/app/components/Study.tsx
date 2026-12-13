import type { ImageRef, ResearchStudy } from "../content/schema";
import { useWidth } from "../hooks/useWidth";
import { arrangeRows } from "../lib/photos";
import { Formula, formatPeriod } from "../lib/text";
import Links from "./Links";
import { RecordingMark, toPlate, useLightbox } from "./Lightbox";
import Photo from "./Photo";

const GAP = 24;

/** Figures side by side at one height, each with its caption underneath. One per row on a phone. */
function Figures({ images, title }: { images: ImageRef[]; title: string }) {
  const { ref, width } = useWidth();
  const { open, viewer } = useLightbox(images.map((image) => toPlate(image, title)));

  // A tall photo is cropped a little, so that it does not set the height of a whole row.
  const ratios = images.map(({ width: w, height: h }) => (w && h ? Math.max(w / h, 0.8) : 1.6));
  const rows =
    width < 640 ? images.map((_, i) => ({ from: i, to: i + 1, height: width / ratios[i] })) : arrangeRows(ratios, width, GAP);

  return (
    <div ref={ref} className="mt-10 space-y-8">
      {width > 0 &&
        rows.map(({ from, to, height }) => (
          <div key={from} className="flex items-start" style={{ gap: GAP }}>
            {images.slice(from, to).map((image, i) => {
              const index = from + i;
              const size = { width: ratios[index] * height, height };
              return (
                <figure key={image.src} className="flex-shrink-0" style={{ width: size.width }}>
                  <button
                    type="button"
                    onClick={() => open(index)}
                    aria-label={`Enlarge: ${image.alt || title}`}
                    className="relative block w-full cursor-zoom-in overflow-hidden bg-white"
                    style={{ height }}
                  >
                    <Photo image={image} sizes={`${Math.ceil(size.width)}px`} className="h-full w-full object-cover" />
                    {image.video && <RecordingMark />}
                  </button>
                  {image.alt && (
                    <figcaption className="mt-3 max-w-[38rem] text-sm leading-relaxed text-ink-soft">
                      <Formula>{image.alt}</Formula>
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        ))}
      {viewer}
    </div>
  );
}

export default function Study({ study }: { study: ResearchStudy }) {
  const period = formatPeriod(study.start, study.end);
  return (
    <article className="mt-20 border-t border-line pt-10 md:mt-28">
      <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h3 className="text-[clamp(1.625rem,2.6vw,2.25rem)] leading-[1.12] tracking-[-0.025em] [text-wrap:balance]">
            <Formula>{study.title}</Formula>
          </h3>
          <p className="mt-3 leading-relaxed text-ink-soft">
            {study.place}
            {study.place && period && <br />}
            {period}
          </p>
        </div>
        <div className="lg:col-span-7">
          <p className="prose-copy whitespace-pre-line">
            <Formula>{study.description}</Formula>
          </p>
          <Links links={study.links} />
        </div>
      </div>
      {study.images.length > 0 && <Figures images={study.images} title={study.title} />}
    </article>
  );
}
