import { Cpu, Code2, FlaskConical, Wrench, Award, ExternalLink } from "lucide-react";
import { useContent } from "../content/useContent";

const ICONS: Record<string, typeof Cpu> = { Cpu, Code2, FlaskConical, Wrench };

export default function Skills() {
  const { skillGroups, coursework: relevantCertifications } = useContent();

  return (
    <section id="certifications" className="py-24 scroll-mt-24">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-2xl text-gray-900 dark:text-gray-50 mb-10">Skills</h2>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
          {skillGroups.map((group, index) => {
            const Icon = ICONS[group.icon] ?? Cpu;
            return (
              <div key={index} className="p-6 bg-white dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800">
                <div className="w-10 h-10 rounded-full bg-[#1e3a8a]/10 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5 text-[#1e3a8a]" />
                </div>
                <h3 className="text-lg text-gray-900 dark:text-gray-50 mb-3">{group.title}</h3>
                <ul className="text-sm text-gray-600 dark:text-gray-400 space-y-1.5">
                  {group.items.map((item, itemIndex) => (
                    <li key={itemIndex}>{item}</li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <h3 className="text-lg text-gray-900 dark:text-gray-50 mb-6">Relevant coursework</h3>
        <div className="grid md:grid-cols-2 gap-6">
          {relevantCertifications.map((cert, index) => (
            <a
              key={index}
              href={cert.link}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-6 bg-white dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-[#1e3a8a] hover:shadow-md transition-all flex flex-col"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-[#1e3a8a]/10 flex items-center justify-center group-hover:bg-[#1e3a8a] transition-colors flex-shrink-0">
                  <Award className="w-5 h-5 text-[#1e3a8a] group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg text-gray-900 dark:text-gray-50 mb-1 group-hover:text-[#1e3a8a] dark:group-hover:text-blue-400 transition-colors">
                    {cert.title}
                  </h3>
                  <div className="text-sm text-gray-600 dark:text-gray-400">{cert.issuer}</div>
                </div>
              </div>

              <div className="mt-auto pt-3 flex items-center gap-1 text-[#1e3a8a] dark:text-blue-400 text-sm">
                <span>View Certificate</span>
                <ExternalLink className="w-4 h-4" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
