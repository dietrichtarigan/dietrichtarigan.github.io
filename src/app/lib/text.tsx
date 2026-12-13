import { Fragment, type ReactNode } from "react";

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉";

/**
 * Sets Unicode subscript digits as real <sub> elements, so Fe₃GaTe₂ uses the
 * page typeface instead of whatever fallback font has those glyphs.
 */
export function Formula({ children }: { children: string }): ReactNode {
  return children.split(/([₀-₉]+)/).map((part, i) =>
    i % 2 === 1 ? (
      <sub key={i}>{[...part].map((c) => SUBSCRIPTS.indexOf(c)).join("")}</sub>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}

/** "2026-12-12" → "Dec 12, 2026", "2023-08" → "Aug 2023", "2023" → "2023". */
export function formatDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year) return "";
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: month ? "short" : undefined,
    day: day ? "numeric" : undefined,
  });
}

export function formatPeriod(start: string, end: string): string {
  if (!start) return formatDate(end);
  return start === end ? formatDate(start) : `${formatDate(start)} – ${end ? formatDate(end) : "present"}`;
}
