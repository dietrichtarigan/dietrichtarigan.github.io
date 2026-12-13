import { useSyncExternalStore } from "react";
import bundled from "../../data/content.json";
import type { SiteContent } from "./schema";

/**
 * Where the page gets its text. Normally that is content.json as validated and
 * bundled by content-plugin.ts. With ?draft in the address, draftView.ts swaps
 * in the dashboard's unpublished draft and keeps it up to date while typing.
 */
let current = bundled as unknown as SiteContent;
const pendingImages = new Map<string, string>();
const listeners = new Set<() => void>();

export const isDraftView = new URLSearchParams(window.location.search).has("draft");

export function showContent(next: SiteContent) {
  current = next;
  listeners.forEach((notify) => notify());
}

/** Photos that exist only in this browser so far: path → data URL. */
export function registerImages(images: Map<string, string>) {
  images.forEach((url, path) => pendingImages.set(path, url));
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useContent(): SiteContent {
  return useSyncExternalStore(subscribe, () => current);
}

/** Address of an image in /public, or of one in the draft that is not uploaded yet. */
export function mediaUrl(path: string): string {
  return pendingImages.get(path) ?? `${import.meta.env.BASE_URL}${path}`;
}
