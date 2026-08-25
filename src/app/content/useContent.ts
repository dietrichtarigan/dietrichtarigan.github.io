import defaultContent from "../../data/content.json";

export type SiteContent = typeof defaultContent;

const STORAGE_KEY = "site-content-preview";

/**
 * Returns the site content. In normal browsing this is just the committed
 * content.json bundled at build time. If the admin dashboard has staged an
 * unpublished preview in this browser (before it's committed to GitHub),
 * that preview is merged on top so the editor can see changes live before
 * publishing.
 */
export function useContent(): SiteContent {
  if (typeof window === "undefined") return defaultContent;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultContent;
    const preview = JSON.parse(raw);
    return { ...defaultContent, ...preview };
  } catch {
    return defaultContent;
  }
}

export function getDefaultContent(): SiteContent {
  return defaultContent;
}

export const CONTENT_PREVIEW_STORAGE_KEY = STORAGE_KEY;
