/** Shown only with ?draft, so a preview is never mistaken for the live site. */
export default function DraftBar() {
  return (
    <aside className="reversed fixed inset-x-0 bottom-0 z-50">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-2 text-sm">
        <p>Draft preview. Only this browser can see it.</p>
        <a href="/" className="link py-2">
          Open the published site
        </a>
      </div>
    </aside>
  );
}
