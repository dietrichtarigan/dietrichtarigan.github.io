import { useId, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Project as ProjectData } from "../content/schema";
import { useContent } from "../content/useContent";
import { EXTERNAL, safeUrl } from "../lib/links";
import { Formula, formatDate } from "../lib/text";
import Photos from "./Photos";

const GROUPS: { label: string; includes: (p: ProjectData) => boolean }[] = [
  { label: "Building now", includes: (p) => p.status === "building" },
  { label: "Independent projects", includes: (p) => p.status !== "building" && p.category === "independent" },
  { label: "Instruments and software", includes: (p) => p.status !== "building" && p.category === "instrumentation" },
  { label: "Academic projects", includes: (p) => p.status !== "building" && p.category === "academic" },
];

const PREVIEW_LENGTH = 420;
const PREVIEW_UPDATES = 3;

/** Cuts at the end of a sentence where possible, otherwise at a word. */
function preview(text: string) {
  const head = text.slice(0, PREVIEW_LENGTH);
  const sentence = Math.max(head.lastIndexOf(". "), head.lastIndexOf(".\n"));
  if (sentence > PREVIEW_LENGTH * 0.35) return head.slice(0, sentence + 1);
  return `${head.slice(0, head.lastIndexOf(" "))}…`;
}

function Links({ links }: { links: ProjectData["links"] }) {
  const safe = links.filter((l) => safeUrl(l.url));
  if (safe.length === 0) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {safe.map((l) => (
        <a key={l.id} href={l.url} {...EXTERNAL} className="button button-quiet">
          {l.label}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

/** Dated progress notes, newest first. */
function Updates({ updates }: { updates: ProjectData["updates"] }) {
  const [all, setAll] = useState(false);
  const listId = useId();
  if (updates.length === 0) return null;

  return (
    <div className="mt-8">
      <h5 className="font-semibold">Progress</h5>
      <ol id={listId} className="mt-3 border-t border-line">
        {(all ? updates : updates.slice(0, PREVIEW_UPDATES)).map((u) => (
          <li key={u.id} className="grid gap-x-5 border-b border-line py-3 leading-relaxed sm:grid-cols-[6.5rem_minmax(0,1fr)]">
            <time dateTime={u.date} className="text-sm leading-[1.75] tabular-nums text-ink-soft">
              {formatDate(u.date)}
            </time>
            <p className="whitespace-pre-line break-words">
              <Formula>{u.text}</Formula>
            </p>
          </li>
        ))}
      </ol>
      {updates.length > PREVIEW_UPDATES && (
        <button
          type="button"
          aria-expanded={all}
          aria-controls={listId}
          onClick={() => setAll((v) => !v)}
          className="link mt-3 py-1 text-[0.9375rem] font-medium"
        >
          {all ? "Show recent only" : `Show all ${updates.length} updates`}
        </button>
      )}
    </div>
  );
}

function Project({ project }: { project: ProjectData }) {
  const [expanded, setExpanded] = useState(false);
  const textId = useId();
  const isLong = project.description.length > PREVIEW_LENGTH * 1.25;
  const hasPhotos = project.images.length > 0;
  const latest = project.updates[0]?.date;

  const title = (
    <>
      <h4 className="text-2xl font-semibold leading-tight tracking-[-0.02em] [text-wrap:balance]">{project.title}</h4>
      {project.status !== "done" && (
        <p className="mt-2 text-[0.9375rem] text-ink-soft">
          {project.status === "building" ? "In progress" : "Paused"}
          {latest && `, last updated ${formatDate(latest)}`}
        </p>
      )}
    </>
  );

  const body = (
    <>
      <p id={textId} className="prose-copy whitespace-pre-line">
        <Formula>{expanded || !isLong ? project.description : preview(project.description)}</Formula>
      </p>
      {isLong && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={textId}
          onClick={() => setExpanded((v) => !v)}
          className="link mt-3 py-1 text-[0.9375rem] font-medium"
        >
          {expanded ? "Show less" : "Read the rest"}
        </button>
      )}
      {project.tags.length > 0 && (
        <p className="mt-5 text-sm leading-relaxed text-ink-soft">{project.tags.join(", ")}</p>
      )}
      <Links links={project.links} />
      <Updates updates={project.updates} />
    </>
  );

  return (
    <article className="grid gap-x-12 gap-y-6 border-t border-line py-10 md:py-14 lg:grid-cols-12">
      {hasPhotos ? (
        <>
          <div className="lg:col-span-7">
            <Photos images={project.images} title={project.title} />
          </div>
          <div className="lg:col-span-5">
            {title}
            <div className="mt-4">{body}</div>
          </div>
        </>
      ) : (
        <>
          <div className="lg:col-span-5">{title}</div>
          <div className="lg:col-span-7">{body}</div>
        </>
      )}
    </article>
  );
}

export default function Projects() {
  const { projects } = useContent();
  const archive = projects.filter((p) => p.status !== "building" && p.category === "archive");

  return (
    <section id="projects" className="wrap section">
      <h2 className="heading">Projects</h2>
      {GROUPS.map(({ label, includes }) => {
        const items = projects.filter(includes);
        if (items.length === 0) return null;
        return (
          <div key={label} className="mt-14">
            <h3 className="mb-6 text-xl tracking-[-0.01em]">{label}</h3>
            {items.map((p) => (
              <Project key={p.id} project={p} />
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
    </section>
  );
}
