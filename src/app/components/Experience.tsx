import { useContent } from "../content/useContent";
import { Formula, formatPeriod } from "../lib/text";

export default function Experience() {
  const { experience } = useContent();

  return (
    <ol className="border-t border-line">
      {experience.map((exp) => {
        const period = formatPeriod(exp.start, exp.end);
        return (
          <li key={exp.id} className="grid gap-x-10 gap-y-2 border-b border-line py-7 md:grid-cols-[15rem_minmax(0,1fr)]">
            <div>
              <h3 className="text-lg leading-snug tracking-[-0.01em]">{exp.title}</h3>
              <p className="mt-1 text-[0.9375rem] leading-snug text-ink-soft">{exp.organization}</p>
              {period && <p className="mt-1 text-[0.9375rem] tabular-nums text-ink-soft">{period}</p>}
            </div>
            <p className="max-w-[38rem] whitespace-pre-line leading-relaxed">
              <Formula>{exp.description}</Formula>
            </p>
          </li>
        );
      })}
    </ol>
  );
}
