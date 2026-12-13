import { useContent } from "../content/useContent";
import { EXTERNAL, safeUrl } from "../lib/links";
import { formatDate } from "../lib/text";
import EmptySection from "./EmptySection";
import { toPlate, useLightbox } from "./Lightbox";
import Photo from "./Photo";

export default function Certificates() {
  const { coursework } = useContent();
  const pictured = coursework.filter((c) => c.images.length > 0);
  const { open, viewer } = useLightbox(
    pictured.map((c) => ({
      ...toPlate(c.images[0], c.title),
      alt: `Certificate: ${c.title}`,
      caption: [c.title, c.issuer, formatDate(c.date)].filter(Boolean).join(", "),
    }))
  );
  if (coursework.length === 0) return <EmptySection id="certificates" title="Certificates" />;

  return (
    <section id="certificates" className="bg-wash">
      <div className="wrap section">
        <h2 className="heading">Certificates</h2>
        <p className="prose-copy mt-6">Online courses I finished alongside my degree. Each link opens Coursera's own record.</p>
        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-8 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-14">
          {coursework.map((c) => (
            <li key={c.id}>
              {c.images.length > 0 && (
                <button
                  type="button"
                  onClick={() => open(pictured.indexOf(c))}
                  aria-label={`Enlarge certificate: ${c.title}`}
                  className="block aspect-[1100/850] w-full cursor-zoom-in overflow-hidden bg-white"
                >
                  <Photo image={c.images[0]} sizes="(min-width: 64rem) 30vw, 50vw" className="h-full w-full object-contain" />
                </button>
              )}
              <h3 className="mt-4 font-semibold leading-snug tracking-[-0.01em] sm:text-lg">{c.title}</h3>
              <p className="mt-1 text-sm leading-snug text-ink-soft sm:text-[0.9375rem]">{c.issuer}</p>
              <p className="mt-1 text-sm tabular-nums text-ink-soft sm:text-[0.9375rem]">{formatDate(c.date)}</p>
              {safeUrl(c.link) && (
                <a
                  href={c.link}
                  {...EXTERNAL}
                  aria-label={`Verify: ${c.title}`}
                  className="link mt-1 inline-block py-2 text-[0.9375rem] font-medium"
                >
                  Verify
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
      {viewer}
    </section>
  );
}
