import { newId, type ImageRef } from "../content/schema";
import { SMALL_SIDE } from "../lib/photos";

const MAX_SIDE = 2400;

/**
 * Prepares a photo for the web: one copy for large screens and a smaller one
 * for phones. Redrawing it also drops the metadata cameras embed, including the
 * GPS position where it was taken. `files` maps paths under /public to data URLs.
 */
export async function preparePhoto(file: File): Promise<{ image: ImageRef; files: Map<string, string> }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const longest = Math.max(bitmap.width, bitmap.height);
  const name = `media/uploads/${newId()}${newId()}`;
  const files = new Map<string, string>();

  const draw = (side: number, suffix: string) => {
    const scale = Math.min(1, side / longest);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    // Browsers without a WebP encoder silently return PNG, so ask for JPEG there.
    let dataUrl = canvas.toDataURL("image/webp", 0.82);
    if (!dataUrl.startsWith("data:image/webp")) dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const path = `${name}${suffix}.${dataUrl.startsWith("data:image/webp") ? "webp" : "jpg"}`;
    files.set(path, dataUrl);
    return { path, width: canvas.width, height: canvas.height };
  };

  const { path: src, width, height } = draw(MAX_SIDE, "");
  const image: ImageRef = { src, alt: "", width, height };
  if (longest > SMALL_SIDE) image.small = draw(SMALL_SIDE, "-small").path;
  bitmap.close();
  return { image, files };
}
