import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import EmptySection from "./EmptySection";
import Series from "./Series";
import { useShowMore } from "./useShowMore";

const PREVIEW_SERIES = 4;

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
