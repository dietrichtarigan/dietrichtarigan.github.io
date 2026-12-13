import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import EmptySection from "./EmptySection";
import ProjectEntry from "./ProjectEntry";

export default function VibeCoding() {
  const { vibeCoding, projects } = useContent();
  const items = projects.filter((p) => p.category === "vibe");
  if (items.length === 0) return <EmptySection id="vibe-coding" title="Vibe coding" />;

  const ordered = [...items.filter((p) => p.status === "building"), ...items.filter((p) => p.status !== "building")];

  return (
    <section id="vibe-coding" className="reversed">
      <div className="wrap section">
        <h2 className="heading">Vibe coding</h2>
        {vibeCoding.intro && (
          <p className="mt-8 max-w-[46rem] whitespace-pre-line text-[clamp(1.25rem,1.9vw,1.625rem)] font-medium leading-[1.4] tracking-[-0.015em]">
            <Formula>{vibeCoding.intro}</Formula>
          </p>
        )}
        <div className="mt-14">
          {ordered.map((p) => (
            <ProjectEntry key={p.id} project={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
