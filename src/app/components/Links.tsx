import { ArrowUpRight } from "lucide-react";
import type { Project } from "../content/schema";
import { EXTERNAL, safeUrl } from "../lib/links";

export default function Links({ links }: { links: Project["links"] }) {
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
