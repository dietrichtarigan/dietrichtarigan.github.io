import { useState } from "react";

/** Starts a long list short. Returns the visible part and the button that reveals the rest. */
export function useShowMore<T>(items: T[], limit: number, noun: string) {
  const [all, setAll] = useState(false);
  const button = items.length > limit && (
    <button
      type="button"
      aria-expanded={all}
      onClick={() => setAll((v) => !v)}
      className="link py-2 text-[0.9375rem] font-medium"
    >
      {all ? "Show fewer" : `Show all ${items.length} ${noun}`}
    </button>
  );
  return { shown: all ? items : items.slice(0, limit), button };
}
