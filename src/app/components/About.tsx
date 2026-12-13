import { mediaUrl, useContent } from "../content/useContent";
import { Formula } from "../lib/text";

export default function About() {
  const { about, hero, site, researchInterests } = useContent();
  const photo = about.photo[0];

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

        {photo && (
          <img
            src={mediaUrl(photo.src)}
            alt={photo.alt || site.name}
            loading="lazy"
            decoding="async"
            className="aspect-[4/5] w-full max-w-[22rem] object-cover lg:sticky lg:top-24"
            style={{ objectPosition: photo.focus }}
          />
        )}
      </div>
    </section>
  );
}
