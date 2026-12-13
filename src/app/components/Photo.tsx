import type { ReactEventHandler } from "react";
import type { ImageRef } from "../content/schema";
import { isDraftView, mediaUrl } from "../content/useContent";
import { SMALL_SIDE } from "../lib/photos";

type Props = {
  image: ImageRef;
  /** Width on the page, as in the <img sizes> attribute. */
  sizes: string;
  alt?: string;
  className?: string;
  onLoad?: ReactEventHandler<HTMLImageElement>;
};

/** A photo from the content, letting the browser pick the smaller copy where that is sharp enough. */
export default function Photo({ image, sizes, alt = "", className, onLoad }: Props) {
  const { src, small, width, height, focus } = image;
  // Photos of a draft are still in this browser, where one copy is enough.
  const both = !isDraftView && small && width && height;
  const smallWidth = both && Math.round(width * Math.min(1, SMALL_SIDE / Math.max(width, height)));

  return (
    <img
      src={mediaUrl(small ?? src)}
      srcSet={both ? `${mediaUrl(small)} ${smallWidth}w, ${mediaUrl(src)} ${width}w` : undefined}
      sizes={both ? sizes : undefined}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={onLoad}
      className={className}
      style={{ objectPosition: focus }}
    />
  );
}
