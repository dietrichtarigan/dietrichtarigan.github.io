import type { SiteContent } from "./schema";

/**
 * Unpublished dashboard work, kept in this browser only. Text goes in
 * localStorage, which also tells the preview tab about every change. Photos
 * are too large for that and go in IndexedDB until they are published.
 */
export type Draft = {
  content: SiteContent;
  /** The published version this draft started from, needed to merge later. */
  base: SiteContent;
  sha: string;
};

export const DRAFT_KEY = "site-draft";

export function readDraft(): Draft | null {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store it. */
export function writeDraft(draft: Draft | null): boolean {
  try {
    if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else localStorage.removeItem(DRAFT_KEY);
    return true;
  } catch {
    return false;
  }
}

function store<T>(mode: IDBTransactionMode, run: (images: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("site-draft", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("images");
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const db = opening.result;
      const transaction = db.transaction("images", mode);
      const request = run(transaction.objectStore("images"));
      transaction.oncomplete = () => {
        db.close();
        resolve(request.result);
      };
      transaction.onerror = transaction.onabort = () => {
        db.close();
        reject(transaction.error);
      };
    };
  });
}

export const saveImage = (path: string, dataUrl: string) => store("readwrite", (s) => s.put(dataUrl, path));
export const clearImages = () => store("readwrite", (s) => s.clear());

export async function readImages(): Promise<Map<string, string>> {
  const [paths, urls] = await Promise.all([
    store("readonly", (s) => s.getAllKeys()),
    store<string[]>("readonly", (s) => s.getAll()),
  ]);
  return new Map(paths.map((path, i) => [String(path), urls[i]]));
}
