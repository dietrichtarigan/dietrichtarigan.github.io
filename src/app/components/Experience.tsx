import { useContent } from "../content/useContent";

export default function Experience() {
  const { experience: experiences } = useContent();

  return (
    <section className="py-24">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-2xl text-gray-900 dark:text-gray-50 mb-10">Experience</h2>

        <div className="space-y-8 max-w-4xl">
          {experiences.map((exp, index) => (
            <div key={index} className="border-l-2 border-[#1e3a8a] dark:border-blue-500 pl-6">
              <div className="mb-2">
                <h3 className="text-xl text-gray-900 dark:text-gray-50">{exp.title}</h3>
                <div className="text-gray-600 dark:text-gray-400">{exp.organization}</div>
              </div>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{exp.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
