import { useContent } from "../content/useContent";

export default function Footer() {
  const { site } = useContent();

  return (
    <footer className="border-t border-neutral-200 dark:border-neutral-800">
      <div className="max-w-5xl mx-auto px-6 py-8 text-sm text-neutral-500 dark:text-neutral-400 flex flex-wrap justify-between gap-2">
        <span>© 2026 {site.name}</span>
        <span>{site.footerUpdated}</span>
      </div>
    </footer>
  );
}
