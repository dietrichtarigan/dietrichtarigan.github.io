import { mediaUrl } from "../content/useContent";
import type { ImageRef } from "../content/schema";
import { useLightbox } from "./Lightbox";
import Photo from "./Photo";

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
      <Photo
        image={image}
        sizes={index === 0 ? "(min-width: 64rem) 55vw, 100vw" : "(min-width: 64rem) 18vw, 33vw"}
        className="h-full w-full object-cover"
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
