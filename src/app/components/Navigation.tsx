import { useEffect, useState } from "react";
import { Menu, X, Sun, Moon } from "lucide-react";
import profileImage from "../../imports/WhatsApp_Image_2026-04-13_at_4.19.05_PM.jpeg";
import { useContent } from "../content/useContent";
import { useTheme } from "../hooks/useTheme";

const LINKS = [
  { href: "#about", label: "About" },
  { href: "#research", label: "Research" },
  { href: "#projects", label: "Projects" },
  { href: "#certifications", label: "Skills" },
  { href: "#contact", label: "Contact" },
];

export default function Navigation() {
  const { site } = useContent();
  const { theme, toggle: toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    const favicon = document.querySelector<HTMLLinkElement>('link[rel="icon"]') ?? (() => {
      const link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
      return link;
    })();

    favicon.type = 'image/jpeg';
    favicon.href = profileImage;
  }, []);

  useEffect(() => {
    const sections = LINKS.map((l) => document.querySelector(l.href)).filter(Boolean) as Element[];
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActiveHash(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 z-50 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <a href="#" className="flex items-center gap-3" aria-label="Go to top">
          <span className="block w-11 h-11 rounded-full overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 shadow-sm">
            <img
              src={profileImage}
              alt="Dietrich Pepalem Tarigan"
              className="w-full h-full object-cover object-center"
            />
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] text-gray-900 dark:text-gray-100 font-semibold">{site.name}</span>
            <span className="block text-[11px] uppercase tracking-[0.14em] text-gray-500 dark:text-gray-400">{site.tagline}</span>
          </span>
        </a>

        <div className="hidden md:flex items-center gap-8">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`transition-colors ${
                activeHash === link.href
                  ? "text-[#1e3a8a] dark:text-blue-400"
                  : "text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              {link.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="w-10 h-10 rounded-md flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <a
            href={`mailto:${site.email}`}
            className="hidden sm:inline-flex px-5 py-2 bg-[#1e3a8a] text-white rounded-md hover:bg-[#1e40af] transition-colors"
          >
            Email Me
          </a>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className="md:hidden w-10 h-10 rounded-md flex items-center justify-center text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0a0a0a] px-6 py-4 flex flex-col gap-4">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`transition-colors ${
                activeHash === link.href
                  ? "text-[#1e3a8a] dark:text-blue-400"
                  : "text-gray-700 dark:text-gray-300"
              }`}
            >
              {link.label}
            </a>
          ))}
          <a
            href={`mailto:${site.email}`}
            className="px-5 py-2 bg-[#1e3a8a] text-white rounded-md hover:bg-[#1e40af] transition-colors text-center"
          >
            Email Me
          </a>
        </div>
      )}
    </nav>
  );
}
