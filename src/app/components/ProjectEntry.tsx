import { useId, useState } from "react";
import type { Project as ProjectData } from "../content/schema";
import { Formula, formatDate } from "../lib/text";
import Links from "./Links";
import Photos from "./Photos";
import { useShowMore } from "./useShowMore";

const PREVIEW_LENGTH = 420;
const PREVIEW_UPDATES = 3;

/** Cuts at the end of a sentence where possible, otherwise at a word. */
function preview(text: string) {
  const head = text.slice(0, PREVIEW_LENGTH);
  const sentence = Math.max(head.lastIndexOf(". "), head.lastIndexOf(".\n"));
  if (sentence > PREVIEW_LENGTH * 0.35) return head.slice(0, sentence + 1);
  return `${head.slice(0, head.lastIndexOf(" "))}…`;
}

/** Dated progress notes, newest first. */
function Updates({ updates }: { updates: ProjectData["updates"] }) {
  const { shown, button } = useShowMore(updates, PREVIEW_UPDATES, "updates");
  if (updates.length === 0) return null;

  return (
    <div className="mt-8">
      <h5 className="font-semibold">Progress</h5>
      <ol className="mt-3 border-t border-line">
        {shown.map((u) => (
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
      {button && <div className="mt-2">{button}</div>}
    </div>
  );
}

type Props = {
  project: ProjectData;
  /** Photos above the text, for entries that stand next to each other. */
  stacked?: boolean;
};

/** One project in Projects, Instruments or Vibe coding. */
export default function ProjectEntry({ project, stacked = false }: Props) {
  const [expanded, setExpanded] = useState(false);
  const textId = useId();
  const isLong = project.description.length > PREVIEW_LENGTH * 1.25;
  const hasPhotos = project.images.length > 0;
  const latest = project.updates[0]?.date;

  // Projects has a heading for each group of entries, the other sections do not.
  const Heading = project.category === "instrumentation" || project.category === "vibe" ? "h3" : "h4";

  const title = (
    <>
      <Heading className="text-2xl font-semibold leading-tight tracking-[-0.02em] [text-wrap:balance]">{project.title}</Heading>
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

  if (stacked) {
    return (
      <article className="border-t border-line py-10">
        {hasPhotos && <Photos images={project.images} title={project.title} sizes="(min-width: 64rem) 45vw, 100vw" />}
        <div className={hasPhotos ? "mt-6" : ""}>{title}</div>
        <div className="mt-3">{body}</div>
      </article>
    );
  }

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
