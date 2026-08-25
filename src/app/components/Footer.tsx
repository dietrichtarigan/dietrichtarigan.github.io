import { useContent } from "../content/useContent";

export default function Footer() {
  const { site } = useContent();

  return (
    <footer className="py-12 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center">
          <div className="text-gray-900 mb-1">{site.name}</div>
          <div className="text-gray-600 text-sm">
            © 2026 · {site.footerUpdated}
          </div>
        </div>
      </div>
    </footer>
  );
}
