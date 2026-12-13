import { useContent } from "../content/useContent";
import { EXTERNAL, safeUrl } from "../lib/links";

export default function Skills() {
  const { skillGroups, coursework } = useContent();

  return (
    <div className="space-y-12">
      <div>
        <h3 className="text-xl tracking-[-0.01em]">Skills</h3>
        <dl className="mt-5 space-y-5">
          {skillGroups.map((group) => (
            <div key={group.id}>
              <dt className="font-semibold">{group.title}</dt>
              <dd className="mt-0.5 leading-relaxed text-ink-soft">{group.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div>
        <h3 className="text-xl tracking-[-0.01em]">Certificates</h3>
        <ul className="mt-5 space-y-4">
          {coursework.map((cert) => (
            <li key={cert.id}>
              <a href={safeUrl(cert.link)} {...EXTERNAL} className="link font-medium">
                {cert.title}
              </a>
              <span className="block text-[0.9375rem] text-ink-soft">{cert.issuer}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
