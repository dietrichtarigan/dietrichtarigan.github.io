import { useContent } from "../content/useContent";

export default function About() {
  const { about } = useContent();

  return (
    <section id="about" className="py-24 bg-gray-50 dark:bg-gray-900/40">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-2xl text-gray-900 dark:text-gray-50 mb-10">{about.heading}</h2>

        <div className="grid md:grid-cols-2 gap-12 max-w-5xl">
          <div className="text-gray-700 dark:text-gray-300 space-y-4" style={{ lineHeight: '1.7' }}>
            {about.paragraphsLeft.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <div className="text-gray-700 dark:text-gray-300 space-y-4" style={{ lineHeight: '1.7' }}>
            {about.paragraphsRight.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
