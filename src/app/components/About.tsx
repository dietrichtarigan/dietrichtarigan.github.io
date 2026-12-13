import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import { toPlate, useLightbox } from "./Lightbox";
import Photo from "./Photo";

export default function About() {
  const { about, hero, site, researchInterests, school } = useContent();
  const { open, viewer } = useLightbox(about.photo.map((photo) => toPlate(photo, site.name)));

  return (
    <section id="about" className="wrap section">
      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <p className="max-w-[46rem] text-[clamp(1.25rem,1.9vw,1.625rem)] font-medium leading-[1.4] tracking-[-0.015em]">
            <Formula>{hero.body}</Formula>
          </p>

          <div className="mt-14 grid gap-x-12 gap-y-6 md:grid-cols-[12rem_minmax(0,1fr)]">
            <h2 className="text-xl leading-snug tracking-[-0.01em]">{about.heading}</h2>
            <div className="prose-copy space-y-4">
              {about.paragraphs.map((p, i) => (
                <p key={i}>
                  <Formula>{p}</Formula>
                </p>
              ))}
              {school.series.length > 0 && (
                <p>
                  <a href="#school" className="link inline-block py-1 font-medium">
                    See the drawings from vocational school
                  </a>
                </p>
              )}
            </div>
          </div>

          <div className="mt-14 grid gap-x-12 gap-y-6 md:grid-cols-[12rem_minmax(0,1fr)]">
            <h2 className="text-xl leading-snug tracking-[-0.01em]">What I work on</h2>
            <dl className="max-w-[38rem] space-y-6">
              {researchInterests.map((interest) => (
                <div key={interest.id}>
                  <dt className="font-semibold">{interest.title}</dt>
                  <dd className="mt-1 leading-relaxed text-ink-soft">
                    <Formula>{interest.description}</Formula>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {about.photo.length > 0 && (
          <div className="grid w-full max-w-[22rem] grid-cols-2 gap-3 self-start lg:sticky lg:top-24">
            {about.photo.map((photo, i) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => open(i)}
                aria-label={`Enlarge photo ${i + 1} of ${about.photo.length}`}
                className={`block cursor-zoom-in overflow-hidden bg-wash ${i === 0 ? "col-span-2 aspect-[4/5]" : "aspect-square"}`}
              >
                <Photo image={photo} sizes={i === 0 ? "22rem" : "11rem"} alt={photo.alt || site.name} className="h-full w-full object-cover" />
              </button>
            ))}
            {viewer}
          </div>
        )}
      </div>
    </section>
  );
}
