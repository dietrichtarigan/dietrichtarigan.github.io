import { isDraftView } from "../content/useContent";

/**
 * Stands in for a section that has no content yet. Visitors never see it; the
 * draft preview shows where the section will appear. In Indonesian, like the
 * dashboard.
 */
export default function EmptySection({ id, title }: { id: string; title: string }) {
  if (!isDraftView) return null;
  return (
    <section id={id} className="wrap section">
      <h2 className="heading">{title}</h2>
      <p className="prose-copy mt-6 text-ink-soft">
        Bagian ini masih kosong, jadi hanya terlihat di pratinjau. Isi lewat dashboard supaya muncul di situs.
      </p>
    </section>
  );
}
