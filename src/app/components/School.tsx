import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import EmptySection from "./EmptySection";
import Series from "./Series";

export default function School() {
  const { school } = useContent();
  const heading = school.heading || "Vocational school";
  if (school.series.length === 0) return <EmptySection id="school" title={heading} />;

  return (
    <section id="school" className="section">
      <div className="wrap">
        <h2 className="heading">{heading}</h2>
        {school.intro && (
          <p className="prose-copy mt-6 whitespace-pre-line">
            <Formula>{school.intro}</Formula>
          </p>
        )}
      </div>
      {school.series.map((series) => (
        <Series key={series.id} series={series} />
      ))}
    </section>
  );
}
