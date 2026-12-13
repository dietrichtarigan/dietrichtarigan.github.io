import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import EmptySection from "./EmptySection";
import ProjectEntry from "./ProjectEntry";

export default function Instruments() {
  const { instruments, projects } = useContent();
  const items = projects.filter((p) => p.category === "instrumentation");
  if (items.length === 0) return <EmptySection id="instruments" title="Instruments" />;

  // What is being built now comes first; the rest keeps its order.
  const ordered = [...items.filter((p) => p.status === "building"), ...items.filter((p) => p.status !== "building")];

  return (
    <section id="instruments" className="wrap section">
      <h2 className="heading">Instruments</h2>
      {instruments.intro && (
        <p className="prose-copy mt-6 whitespace-pre-line">
          <Formula>{instruments.intro}</Formula>
        </p>
      )}
      <div className="mt-12 grid gap-x-12 lg:grid-cols-2">
        {ordered.map((p) => (
          <ProjectEntry key={p.id} project={p} stacked />
        ))}
      </div>
    </section>
  );
}
