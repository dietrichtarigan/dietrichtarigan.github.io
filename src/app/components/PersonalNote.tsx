import { useContent } from "../content/useContent";

export default function PersonalNote() {
  const { personalNote } = useContent();

  return (
    <section className="bg-wash">
      <div className="wrap section grid gap-x-12 gap-y-6 md:grid-cols-12">
        <h2 className="text-2xl leading-tight tracking-[-0.02em] md:col-span-4">{personalNote.heading}</h2>
        <div className="prose-copy space-y-4 md:col-span-8">
          {personalNote.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <p className="italic">{personalNote.closing}</p>
        </div>
      </div>
    </section>
  );
}
