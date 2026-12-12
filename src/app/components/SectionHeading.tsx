import type { ReactNode } from "react";

/**
 * Consistent section header: a small uppercase eyebrow label above a serif
 * heading. Used across every major section so the page reads as one
 * designed system instead of ad-hoc headings per component.
 */
export default function SectionHeading({
  eyebrow,
  children,
  className = "",
}: {
  eyebrow: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mb-12 ${className}`}>
      <div className="flex items-center gap-3 mb-3">
        <span className="text-xs uppercase tracking-[0.18em] text-[#1e3a8a] dark:text-blue-400 font-medium">
          {eyebrow}
        </span>
        <span className="h-px flex-1 max-w-16 bg-[#1e3a8a]/25 dark:bg-blue-400/25" />
      </div>
      <h2 className="text-3xl md:text-4xl text-gray-900 dark:text-gray-50" style={{ letterSpacing: '-0.02em' }}>
        {children}
      </h2>
    </div>
  );
}
