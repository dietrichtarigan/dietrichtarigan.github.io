import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import type { Project, SiteContent } from "../content/schema";
import { isDraftView, useContent } from "../content/useContent";
import { useTheme } from "../hooks/useTheme";

type Link = {
  id: string;
  label: string;
  /** Only in the menu: the row at the top has no room for every section. */
  menuOnly?: boolean;
  empty?: (content: SiteContent) => boolean;
};

const noProject = (category: Project["category"]) => (c: SiteContent) => !c.projects.some((p) => p.category === category);

const LINKS: Link[] = [
  { id: "about", label: "About" },
  { id: "research", label: "Research" },
  { id: "instruments", label: "Instruments", empty: noProject("instrumentation") },
  { id: "projects", label: "Projects" },
  { id: "vibe-coding", label: "Vibe coding", menuOnly: true, empty: noProject("vibe") },
  { id: "experience", label: "Experience" },
  { id: "certificates", label: "Certificates", menuOnly: true, empty: (c) => c.coursework.length === 0 },
  { id: "school", label: "Vocational school", menuOnly: true, empty: (c) => c.school.series.length === 0 },
  { id: "organizations", label: "Organizations", empty: (c) => c.organizations.length === 0 },
  { id: "lecture-notes", label: "Lecture notes", menuOnly: true, empty: (c) => c.lectureNotes.notes.length === 0 },
  { id: "photography", label: "Photography", menuOnly: true, empty: (c) => c.photography.series.length === 0 },
  { id: "music", label: "Music", empty: (c) => c.music.concerts.length + c.music.tracks.length === 0 },
  { id: "contact", label: "Contact" },
];

export default function Navigation() {
  const content = useContent();
  const links = LINKS.filter((l) => isDraftView || !l.empty?.(content));
  const ids = links.map((l) => l.id).join(" ");
  const { theme, toggle } = useTheme();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  // While the large name is on screen the bar stays clear and unlabelled.
  const [overHero, setOverHero] = useState(true);

  useEffect(() => {
    const name = document.getElementById("name");
    if (!name) return;
    const observer = new IntersectionObserver(([entry]) => setOverHero(entry.isIntersecting), {
      rootMargin: "-72px 0px 0px 0px",
    });
    observer.observe(name);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const order = ids.split(" ");
    const sections = order.map((id) => document.getElementById(id)).filter((el) => el !== null);
    const inView = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => (e.isIntersecting ? inView.add(e.target.id) : inView.delete(e.target.id)));
        setActive(order.find((id) => inView.has(id)) ?? "");
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [ids]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const solid = !overHero || open;

  return (
    <nav
      aria-label="Main"
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-200 ${
        solid ? "border-line bg-paper" : "border-transparent"
      }`}
    >
      <div className="wrap flex h-14 items-center justify-between">
        <a
          href="#top"
          tabIndex={solid ? undefined : -1}
          aria-hidden={!solid}
          className={`font-semibold tracking-[-0.01em] transition-opacity duration-200 ${
            solid ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        >
          {content.site.name}
        </a>

        <div data-quiet className="-mr-3 flex items-center">
          <ul className="mr-3 hidden items-center gap-7 text-[0.9375rem] xl:flex">
            {links.filter((l) => !l.menuOnly).map((link) => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  onClick={() => setOpen(false)}
                  aria-current={active === link.id ? "location" : undefined}
                  className={`underline-offset-[0.35em] transition-colors hover:text-ink ${
                    active === link.id ? "text-ink underline" : solid ? "text-ink-soft" : "text-ink"
                  }`}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <button
            ref={toggleRef}
            type="button"
            onClick={() => toggle(toggleRef.current)}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="icon-button"
          >
            {theme === "dark" ? <Sun className="h-[1.15rem] w-[1.15rem]" /> : <Moon className="h-[1.15rem] w-[1.15rem]" />}
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="menu"
            className="icon-button"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <ul
          id="menu"
          className="wrap max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-t border-line bg-paper pb-6 pt-3 md:columns-3 md:gap-x-12 md:pb-8 md:pt-5"
        >
          {links.map((link) => (
            <li key={link.id} className="break-inside-avoid">
              <a
                href={`#${link.id}`}
                onClick={() => setOpen(false)}
                className="block py-2 text-[1.375rem] md:py-2.5 md:text-2xl font-semibold tracking-[-0.02em]"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}
