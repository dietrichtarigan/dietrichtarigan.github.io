import type { Project } from "../content/schema";
import { useContent } from "../content/useContent";
import { Formula } from "../lib/text";
import Links from "./Links";
import ProjectEntry from "./ProjectEntry";

/** Categories with a section of their own. */
const ELSEWHERE: Project["category"][] = ["instrumentation", "vibe"];

const GROUPS: { label: string; includes: (p: Project) => boolean }[] = [
  { label: "Building now", includes: (p) => p.status === "building" },
  { label: "Independent projects", includes: (p) => p.status !== "building" && p.category === "independent" },
  { label: "Academic projects", includes: (p) => p.status !== "building" && p.category === "academic" },
];

export default function Projects() {
  const projects = useContent().projects.filter((p) => !ELSEWHERE.includes(p.category));
  const archive = projects.filter((p) => p.status !== "building" && p.category === "archive");

  return (
    <section id="projects" className="bg-wash">
      <div className="wrap section">
      <h2 className="heading">Projects</h2>
      {GROUPS.map(({ label, includes }) => {
        const items = projects.filter(includes);
        if (items.length === 0) return null;
        return (
          <div key={label} className="mt-14">
            <h3 className="mb-6 text-xl tracking-[-0.01em]">{label}</h3>
            {items.map((p) => (
              <ProjectEntry key={p.id} project={p} />
            ))}
          </div>
        );
      })}
      {archive.map((p) => (
        <div key={p.id} className="border-t border-line py-10 last:pb-0">
          <h3 className="text-xl tracking-[-0.01em]">{p.title}</h3>
          <p className="prose-copy mt-2 text-ink-soft">
            <Formula>{p.description}</Formula>
          </p>
          <Links links={p.links} />
        </div>
      ))}
      </div>
    </section>
  );
}
