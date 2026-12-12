import { useId, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import kerrImage from "../../imports/image-1.png";
import ivMeasurementImage from "../../imports/image-2.png";
import fetMeasurementImage from "../../imports/image-3.png";
import doublePendulumImage from "../../imports/image.png";
import iotHealthImage1 from "../../imports/image-4.png";
import iotHealthImage2 from "../../imports/iot-health-2.jpeg";
import tempControlImage1 from "../../imports/image-5.jpg";
import tempControlImage2 from "../../imports/image-6.png";
import tempControlImage3 from "../../imports/image-7.png";
import { useContent } from "../content/useContent";
import { EXTERNAL, Formula, safeUrl } from "../lib/text";
import { useLightbox } from "./Lightbox";

// Project photos live as static imports (not admin-editable: swapping them
// means replacing a file in the repo), keyed by the imageKey/imageKeys each
// project in content.json points at.
const IMAGES: Record<string, string> = {
  kerr: kerrImage,
  iv: ivMeasurementImage,
  fet: fetMeasurementImage,
  pendulum: doublePendulumImage,
  iotHealth1: iotHealthImage1,
  iotHealth2: iotHealthImage2,
  tempControl1: tempControlImage1,
  tempControl2: tempControlImage2,
  tempControl3: tempControlImage3,
};

type ProjectData = {
  title: string;
  description: string;
  tags: string[];
  imageKey?: string;
  imageKeys?: string[];
  links: { label: string; url: string }[];
};

// Screenshots read from their top-left corner; photos need their subject.
const FOCUS: Record<string, string> = { [tempControlImage1]: "50% 58%", [iotHealthImage2]: "50% 70%" };

const PREVIEW_LENGTH = 420;

/** Cuts at the end of a sentence where possible, otherwise at a word. */
function preview(text: string) {
  const head = text.slice(0, PREVIEW_LENGTH);
  const sentence = Math.max(head.lastIndexOf(". "), head.lastIndexOf(".\n"));
  if (sentence > PREVIEW_LENGTH * 0.35) return head.slice(0, sentence + 1);
  return `${head.slice(0, head.lastIndexOf(" "))}…`;
}

function imagesOf(project: ProjectData) {
  return [project.imageKey, ...(project.imageKeys ?? [])].map((key) => (key ? IMAGES[key] : undefined)).filter((src) => src !== undefined);
}

function Links({ links }: { links: ProjectData["links"] }) {
  const safe = (links ?? []).map((l) => ({ ...l, url: safeUrl(l.url) })).filter((l) => l.url);
  if (safe.length === 0) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {safe.map((l) => (
        <a key={l.url} href={l.url} {...EXTERNAL} className="button button-quiet">
          {l.label}
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}

function Project({ project }: { project: ProjectData }) {
  const [expanded, setExpanded] = useState(false);
  const textId = useId();
  const images = imagesOf(project);
  const { open, viewer } = useLightbox(
    images.map((src, i) => ({
      src,
      alt: images.length > 1 ? `${project.title}, image ${i + 1} of ${images.length}` : project.title,
      caption: project.title,
    }))
  );
  const isLong = project.description.length > PREVIEW_LENGTH * 1.25;

  return (
    <article className="grid gap-x-12 gap-y-6 border-t border-line py-10 md:py-14 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <button
          type="button"
          onClick={() => open(0)}
          aria-label={`Enlarge image: ${project.title}`}
          className="block aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-wash"
        >
          <img
            src={images[0]}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
            style={{ objectPosition: FOCUS[images[0]] ?? "0% 0%" }}
          />
        </button>
        {images.length > 1 && (
          <div className="mt-3 grid grid-cols-3 gap-3">
            {images.slice(1).map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => open(i + 1)}
                aria-label={`Enlarge image ${i + 2} of ${images.length}: ${project.title}`}
                className="block aspect-[16/10] cursor-zoom-in overflow-hidden bg-wash"
              >
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: FOCUS[src] ?? "0% 0%" }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-5">
        <h4 className="text-2xl font-semibold leading-tight tracking-[-0.02em] [text-wrap:balance]">{project.title}</h4>
        <p id={textId} className="prose-copy mt-4 whitespace-pre-line">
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
      </div>
      {viewer}
    </article>
  );
}

export default function Projects() {
  const { projects } = useContent();
  const groups: { label: string; items: ProjectData[] }[] = [
    { label: "Instruments and software", items: projects.instrumentation },
    { label: "Academic projects", items: projects.academic },
  ];
  // Entries without a photo are pointers elsewhere, so they close the list.
  const more = groups.flatMap((g) => g.items).filter((p) => imagesOf(p).length === 0);

  return (
    <section id="projects" className="wrap section">
      <h2 className="heading">Projects</h2>
      {groups.map((group) => (
        <div key={group.label} className="mt-14">
          <h3 className="mb-6 text-xl tracking-[-0.01em]">{group.label}</h3>
          {group.items
            .filter((p) => imagesOf(p).length > 0)
            .map((p) => (
              <Project key={p.title} project={p} />
            ))}
        </div>
      ))}
      {more.map((p) => (
        <div key={p.title} className="border-t border-line pt-10">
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
