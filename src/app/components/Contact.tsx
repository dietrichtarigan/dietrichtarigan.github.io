import { useEffect, useRef, useState } from "react";
import { useContent } from "../content/useContent";
import { EXTERNAL } from "../lib/links";
import { formatDate } from "../lib/text";

export default function Contact() {
  const { contact, site, music, lectureNotes, updated } = useContent();
  const hasEmbeds = music.concerts.length + music.tracks.length + lectureNotes.notes.length > 0;
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
    } catch {
      return; // Clipboard blocked: the address is still there to select.
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section id="contact" className="reversed">
      <div className="wrap section !pb-8">
        <h2 className="heading">{contact.heading}</h2>
        <p className="prose-copy mt-6 text-ink-soft">{contact.body}</p>

        <a
          href={`mailto:${contact.email}`}
          className="mt-12 block w-fit max-w-full break-words text-[clamp(1.375rem,4.6vw,3.5rem)] font-semibold tracking-[-0.03em] underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
        >
          {contact.email}
        </a>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button type="button" onClick={copy} className="button">
            <span aria-live="polite">{copied ? "Address copied" : "Copy address"}</span>
          </button>
          <a href={`https://github.com/${contact.github}`} {...EXTERNAL} className="button button-quiet">
            GitHub
          </a>
          <a href={`https://linkedin.com/in/${contact.linkedin}`} {...EXTERNAL} className="button button-quiet">
            LinkedIn
          </a>
        </div>

        <footer className="mt-24 flex flex-col gap-x-10 gap-y-3 border-t border-line pt-6 text-sm leading-relaxed text-ink-soft md:flex-row md:justify-between">
          <p>
            © {new Date().getFullYear()} {site.name}, {contact.location}. Updated {formatDate(updated)}.
          </p>
          <p>
            {hasEmbeds
              ? "No cookies or trackers. YouTube, Spotify and Google Drive load only when you open something from them."
              : "No cookies, no trackers."}{" "}
            <a href="https://github.com/dietrichtarigan/dietrichtarigan.github.io" {...EXTERNAL} className="link">
              Source code
            </a>
          </p>
        </footer>
      </div>
    </section>
  );
}
