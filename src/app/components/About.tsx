import profileImage from "../../imports/WhatsApp_Image_2026-04-13_at_4.19.05_PM.jpeg";
import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";

export default function About() {
  const { about, hero, site, researchInterests } = useContent();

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
              {[...about.paragraphsLeft, ...about.paragraphsRight].map((p, i) => (
                <p key={i}>
                  <Formula>{p}</Formula>
                </p>
              ))}
            </div>
          </div>

          <div className="mt-14 grid gap-x-12 gap-y-6 md:grid-cols-[12rem_minmax(0,1fr)]">
            <h2 className="text-xl leading-snug tracking-[-0.01em]">What I work on</h2>
            <dl className="max-w-[38rem] space-y-6">
              {researchInterests.map((interest, i) => (
                <div key={i}>
                  <dt className="font-semibold">{interest.title}</dt>
                  <dd className="mt-1 leading-relaxed text-ink-soft">
                    <Formula>{interest.description}</Formula>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <img
          src={profileImage}
          alt={`${site.name} in front of a river and bridge on an overcast day`}
          width={1125}
          height={2000}
          loading="lazy"
          decoding="async"
          className="aspect-[4/5] w-full max-w-[22rem] object-cover object-[50%_62%] lg:sticky lg:top-24"
        />
      </div>
    </section>
  );
}
