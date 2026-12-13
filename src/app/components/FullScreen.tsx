import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

/** For close buttons inside. Closing natively is what returns focus to the page. */
export const closeFullScreen = (e: { currentTarget: Element }) => e.currentTarget.closest("dialog")?.close();

type Props = {
  label: string;
  onClose: () => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  children: ReactNode;
};

/**
 * Covers the screen while mounted. Built on the native <dialog>, which brings
 * focus trapping, Escape to close and focus return for free.
 */
export default function FullScreen({ label, onClose, onKeyDown, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, []);

  return (
    <dialog ref={ref} className="lightbox" aria-label={label} onClose={onClose} onKeyDown={onKeyDown}>
      <div className="flex h-full flex-col">{children}</div>
    </dialog>
  );
}
