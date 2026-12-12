import type { ReactNode } from "react";

/**
 * Page section: a thin rule on top, a short label in a narrow left column,
 * and the content on the right. On small screens the label sits above.
 */
export default function Section({
  id,
  label,
  children,
}: {
  id?: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="border-t border-neutral-200 dark:border-neutral-800">
      <div className="max-w-5xl mx-auto px-6 py-16 md:py-20 grid md:grid-cols-[10rem_1fr] gap-x-12 gap-y-6">
        <h2 className="font-sans text-sm font-medium text-neutral-500 dark:text-neutral-400 md:pt-1.5">
          {label}
        </h2>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

/** Serif heading used for the first line inside a section's content column. */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-2xl md:text-[1.75rem] text-neutral-900 dark:text-neutral-50 mb-6 leading-snug">
      {children}
    </h3>
  );
}

/** Small sans label for groups inside a section. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return (
    <h4 className="font-sans text-xs font-medium uppercase tracking-[0.12em] text-neutral-500 dark:text-neutral-400 mb-5">
      {children}
    </h4>
  );
}
