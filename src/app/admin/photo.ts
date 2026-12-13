import { newId } from "../content/schema";

const MAX_SIDE = 1800;

/**
 * Shrinks a photo for the web. Redrawing it also drops the metadata phones
 * embed, including the GPS position where it was taken.
 */
export async function preparePhoto(file: File): Promise<{ path: string; dataUrl: string }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  // Browsers without a WebP encoder silently return PNG, so ask for JPEG there.
  let dataUrl = canvas.toDataURL("image/webp", 0.82);
  if (!dataUrl.startsWith("data:image/webp")) dataUrl = canvas.toDataURL("image/jpeg", 0.85);
  const extension = dataUrl.startsWith("data:image/webp") ? "webp" : "jpg";
  return { path: `media/uploads/${newId()}${newId()}.${extension}`, dataUrl };
}
