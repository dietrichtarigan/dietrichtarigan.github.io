import { DRAFT_KEY, readDraft, readImages } from "./draft";
import { check, withoutHidden } from "./schema";
import { registerImages, showContent } from "./useContent";

async function refresh() {
  const draft = readDraft();
  if (!draft) return;
  registerImages(await readImages().catch(() => new Map()));
  showContent(withoutHidden(check(draft.content).content));
}

/** Shows the dashboard's draft and follows it live from the other tab. */
export async function followDraft() {
  window.addEventListener("storage", (e) => e.key === DRAFT_KEY && refresh());
  await refresh();
}
