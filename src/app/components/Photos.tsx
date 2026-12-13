import type { ImageRef } from "../content/schema";
import { RecordingMark, toPlate, useLightbox } from "./Lightbox";
import Photo from "./Photo";

type Props = {
  images: ImageRef[];
  title: string;
  /** Width of the cover on the page, as in the <img sizes> attribute. */
  sizes?: string;
};

/** A cover photo with smaller ones beneath it, all opening in the viewer. */
export default function Photos({ images, title, sizes = "(min-width: 64rem) 55vw, 100vw" }: Props) {
  const { open, viewer } = useLightbox(images.map((image) => toPlate(image, title)));

  // One, two or four small photos look best in pairs, the rest in threes.
  const columns = [2, 3, 5].includes(images.length) ? "grid-cols-2" : "grid-cols-3";

  const photo = (image: ImageRef, index: number) => (
    <button
      key={image.src}
      type="button"
      onClick={() => open(index)}
      aria-label={`${image.video ? "Play recording, image" : "Enlarge image"} ${index + 1} of ${images.length}: ${title}`}
      className="relative block aspect-[16/10] w-full cursor-zoom-in overflow-hidden bg-wash"
    >
      <Photo
        image={image}
        sizes={index === 0 ? sizes : "(min-width: 64rem) 25vw, 50vw"}
        className="h-full w-full object-cover"
      />
      {image.video && <RecordingMark compact={index > 0} />}
    </button>
  );

  return (
    <div>
      {images.slice(0, 1).map(photo)}
      {images.length > 1 && (
        <div className={`mt-3 grid gap-3 ${columns}`}>{images.slice(1).map((image, i) => photo(image, i + 1))}</div>
      )}
      {viewer}
    </div>
  );
}
