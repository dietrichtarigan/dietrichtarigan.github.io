import { Mail, Github, Linkedin, MapPin } from "lucide-react";
import { useContent } from "../content/useContent";

export default function Contact() {
  const { contact } = useContent();

  return (
    <section id="contact" className="py-24 bg-gray-50 dark:bg-gray-900/40">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-2xl text-gray-900 dark:text-gray-50 mb-8">{contact.heading}</h2>

        <p className="text-lg text-gray-700 dark:text-gray-300 mb-10 max-w-2xl" style={{ lineHeight: '1.7' }}>
          {contact.body}
        </p>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl">
          <a
            href={`mailto:${contact.email}`}
            className="group p-6 bg-white dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-[#1e3a8a] hover:shadow-md transition-all flex items-start gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-[#1e3a8a]/10 flex items-center justify-center group-hover:bg-[#1e3a8a] transition-colors flex-shrink-0">
              <Mail className="w-6 h-6 text-[#1e3a8a] group-hover:text-white transition-colors" />
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Email</div>
              <div className="text-gray-900 dark:text-gray-100 break-words">{contact.email}</div>
            </div>
          </a>

          <a
            href={`https://github.com/${contact.github}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group p-6 bg-white dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-[#1e3a8a] hover:shadow-md transition-all flex items-start gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-[#1e3a8a]/10 flex items-center justify-center group-hover:bg-[#1e3a8a] transition-colors flex-shrink-0">
              <Github className="w-6 h-6 text-[#1e3a8a] group-hover:text-white transition-colors" />
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">GitHub</div>
              <div className="text-gray-900 dark:text-gray-100">{contact.github}</div>
            </div>
          </a>

          <a
            href={`https://linkedin.com/in/${contact.linkedin}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group p-6 bg-white dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-[#1e3a8a] hover:shadow-md transition-all flex items-start gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-[#1e3a8a]/10 flex items-center justify-center group-hover:bg-[#1e3a8a] transition-colors flex-shrink-0">
              <Linkedin className="w-6 h-6 text-[#1e3a8a] group-hover:text-white transition-colors" />
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">LinkedIn</div>
              <div className="text-gray-900 dark:text-gray-100">{contact.linkedinDisplay}</div>
            </div>
          </a>

          <div className="p-6 bg-white dark:bg-gray-900/60 rounded-lg border border-gray-200 dark:border-gray-800 flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center flex-shrink-0">
              <MapPin className="w-6 h-6 text-gray-600 dark:text-gray-400" />
            </div>
            <div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Location</div>
              <div className="text-gray-900 dark:text-gray-100">{contact.location}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
