import { ArrowUpRight } from "lucide-react";
import { useContent } from "../content/useContent";
import { EXTERNAL, safeUrl } from "../lib/links";
import { Formula, formatPeriod } from "../lib/text";
import EmptySection from "./EmptySection";
import Photos from "./Photos";

function linkText(url: string, name: string) {
  const host = new URL(url).hostname;
  if (/(^|\.)instagram\.com$/.test(host)) return "See the Instagram account";
  return /(^|\.)fliphtml5\.com$/.test(host) ? "Read the magazine" : `Visit ${name}`;
}

export default function Organizations() {
  const { organizations } = useContent();
  if (organizations.length === 0) return <EmptySection id="organizations" title="Organizations" />;

  return (
    <section id="organizations" className="bg-wash">
      <div className="wrap section">
        <h2 className="heading">Organizations</h2>
        <ol className="mt-14 border-t border-line">
          {organizations.map((org) => {
            const period = formatPeriod(org.start, org.end);
            return (
              <li key={org.id} className="grid gap-x-12 gap-y-5 border-b border-line py-9 lg:grid-cols-12">
                <div className={org.images.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
                  <div className="grid gap-x-12 gap-y-4 md:grid-cols-[15rem_minmax(0,1fr)]">
                    <div>
                      <h3 className="text-2xl leading-tight tracking-[-0.02em]">{org.name}</h3>
                      <p className="mt-2 leading-snug">{org.role}</p>
                      {period && <p className="mt-1 text-[0.9375rem] tabular-nums text-ink-soft">{period}</p>}
                    </div>
                    <div>
                      {org.description && (
                        <p className="prose-copy whitespace-pre-line">
                          <Formula>{org.description}</Formula>
                        </p>
                      )}
                      {safeUrl(org.link) && (
                        <a href={org.link} {...EXTERNAL} className="link mt-4 inline-flex items-center gap-1.5 py-1 font-medium">
                          {linkText(org.link, org.name)}
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
                {org.images.length > 0 && (
                  <div className="lg:col-span-5">
                    <Photos images={org.images} title={org.name} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
