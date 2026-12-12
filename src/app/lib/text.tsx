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

/**
 * Only lets web and mail links through. Link targets come from content.json
 * and from the admin preview, so a `javascript:` URL must never be rendered.
 */
export function safeUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const { protocol } = new URL(url);
    return protocol === "https:" || protocol === "http:" || protocol === "mailto:" ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Attributes for links that leave the site. */
export const EXTERNAL = { target: "_blank", rel: "noopener noreferrer" } as const;
