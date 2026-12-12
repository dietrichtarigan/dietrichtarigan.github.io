import { useContent } from "../content/useContent";
import Section from "./Section";

export default function ResearchInterests() {
  const { researchInterests: interests } = useContent();

  return (
    <Section label="Interests">
      <dl className="max-w-2xl divide-y divide-neutral-200 dark:divide-neutral-800">
        {interests.map((interest, index) => (
          <div key={index} className="py-4 first:pt-0 last:pb-0">
            <dt className="font-medium text-neutral-900 dark:text-neutral-100 mb-1">{interest.title}</dt>
            <dd className="text-neutral-600 dark:text-neutral-400 leading-relaxed">{interest.description}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
