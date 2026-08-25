import { useContent } from "../content/useContent";

export default function Footer() {
  const { site } = useContent();

  return (
    <footer className="py-12 border-t border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center">
          <div className="text-gray-900 dark:text-gray-100 mb-1">{site.name}</div>
          <div className="text-gray-600 dark:text-gray-400 text-sm">
            © 2026 · {site.footerUpdated}
          </div>
        </div>
      </div>
    </footer>
  );
}
