import { useContent } from "../content/useContent";

export default function Skills() {
  const { skillGroups } = useContent();

  return (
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
  );
}
