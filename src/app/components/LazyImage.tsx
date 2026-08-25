import { useState, type ImgHTMLAttributes } from "react";

/**
 * <img> with a pulsing skeleton behind it until the image finishes loading —
 * useful for the larger research figures so the layout doesn't show a bare
 * gray box while they're still fetching.
 */
export default function LazyImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [loaded, setLoaded] = useState(false);
  const { className = "", ...rest } = props;

  return (
    <div className="relative">
      {!loaded && <div className="absolute inset-0 animate-pulse bg-gray-200 dark:bg-gray-700" />}
      <img
        {...rest}
        onLoad={(e) => {
          setLoaded(true);
          props.onLoad?.(e);
        }}
        className={`relative transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"} ${className}`}
      />
    </div>
  );
}
