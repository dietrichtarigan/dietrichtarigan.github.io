import { useLayoutEffect, useRef, useState } from "react";
import type { ImageRef, PhotoSeries } from "../content/schema";
import { mediaUrl, useContent } from "../content/useContent";
import { arrangeRows } from "../lib/photos";
import { Formula, formatDate } from "../lib/text";
import EmptySection from "./EmptySection";
import { useLightbox } from "./Lightbox";
import Photo from "./Photo";
import { useShowMore } from "./useShowMore";

const PREVIEW_PHOTOS = 12;
const PREVIEW_SERIES = 4;

function Gallery({ images, title }: { images: ImageRef[]; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  // Only photos added outside the dashboard come without a size.
  const [measured, setMeasured] = useState<Record<string, number>>({});
  const { shown, button } = useShowMore(images, PREVIEW_PHOTOS, "photos");
  const { open, viewer } = useLightbox(
    images.map((image) => ({ src: mediaUrl(image.src), alt: image.alt || title, caption: image.alt || title }))
  );

  useLayoutEffect(() => {
    const element = box.current!;
    const measure = () => setWidth(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const gap = width < 640 ? 4 : 10;
  const ratios = shown.map(({ src, width: w, height: h }) => (w && h ? w / h : measured[src] ?? 1.5));
  const rows = width > 0 ? arrangeRows(ratios, width, gap) : [];

  return (
    // Edge to edge on a phone, where every pixel of a photo counts.
    <div className="mx-auto mt-7 max-w-[90rem] md:px-[clamp(1.25rem,4vw,3.5rem)]">
      <div ref={box} className="flex flex-col" style={{ gap }}>
        {rows.map(({ from, to, height }) => (
          <div key={from} className="flex" style={{ gap }}>
            {shown.slice(from, to).map((image, i) => {
              const index = from + i;
              const size = { width: ratios[index] * height, height };
              return (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => open(index)}
                  aria-label={`Enlarge photo ${index + 1} of ${images.length}: ${image.alt || title}`}
                  className="block flex-shrink-0 cursor-zoom-in bg-wash"
                  style={size}
                >
                  <Photo
                    image={image}
                    sizes={`${Math.ceil(size.width)}px`}
                    className="h-full w-full object-cover"
                    onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
                      if (image.width || !naturalHeight) return;
                      setMeasured((before) => ({ ...before, [image.src]: naturalWidth / naturalHeight }));
                    }}
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {button && <div className="mt-4 max-md:px-5">{button}</div>}
      {viewer}
    </div>
  );
}

function Series({ series }: { series: PhotoSeries }) {
  const details = [series.place, formatDate(series.date)].filter(Boolean).join(", ");
  return (
    <article className="mt-16 first-of-type:mt-14 md:mt-24">
      <div className="wrap grid gap-x-12 gap-y-4 md:grid-cols-12">
        <div className="md:col-span-5">
          <h3 className="text-2xl leading-tight tracking-[-0.02em]">{series.title}</h3>
          {details && <p className="mt-1.5 text-[0.9375rem] text-ink-soft">{details}</p>}
        </div>
        {series.description && (
          <p className="prose-copy whitespace-pre-line md:col-span-7">
            <Formula>{series.description}</Formula>
          </p>
        )}
      </div>
      <Gallery images={series.images} title={series.title} />
    </article>
  );
}

export default function Photography() {
  const { photography } = useContent();
  const { shown, button } = useShowMore(photography.series, PREVIEW_SERIES, "series");
  if (photography.series.length === 0) return <EmptySection id="photography" title="Photography" />;

  return (
    <section id="photography" className="reversed section">
      <div className="wrap">
        <h2 className="heading">Photography</h2>
        {photography.intro && (
          <p className="prose-copy mt-6 whitespace-pre-line">
            <Formula>{photography.intro}</Formula>
          </p>
        )}
      </div>
      {shown.map((series) => (
        <Series key={series.id} series={series} />
      ))}
      {button && <div className="wrap mt-12">{button}</div>}
    </section>
  );
}
