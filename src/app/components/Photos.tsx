import { mediaUrl } from "../content/useContent";
import type { ImageRef } from "../content/schema";
import { useLightbox } from "./Lightbox";

/** A cover photo with smaller ones beneath it, all opening in the viewer. */
export default function Photos({ images, title }: { images: ImageRef[]; title: string }) {
  const { open, viewer } = useLightbox(
    images.map((image) => ({ src: mediaUrl(image.src), alt: image.alt || title, caption: image.alt || title }))
  );

  const photo = (image: ImageRef, index: number) => (
    <button
      key={image.src}
      type="button"
      onClick={() => open(index)}
      aria-label={`Enlarge image ${index + 1} of ${images.length}: ${title}`}
      className="block aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-wash"
    >
      <img
        src={mediaUrl(image.src)}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
        style={{ objectPosition: image.focus }}
      />
    </button>
  );

  return (
    <div>
      {images.slice(0, 1).map(photo)}
      {images.length > 1 && (
        <div className="mt-3 grid grid-cols-3 gap-3">{images.slice(1).map((image, i) => photo(image, i + 1))}</div>
      )}
      {viewer}
    </div>
  );
}
