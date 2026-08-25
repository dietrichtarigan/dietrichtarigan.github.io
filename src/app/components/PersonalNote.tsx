import { useContent } from "../content/useContent";

export default function PersonalNote() {
  const { personalNote } = useContent();

  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="max-w-3xl">
          <h2 className="text-2xl text-gray-900 dark:text-gray-50 mb-6">{personalNote.heading}</h2>

          <div className="space-y-4 text-gray-700 dark:text-gray-300 leading-relaxed">
            {personalNote.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}

            <p className="italic">{personalNote.closing}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
