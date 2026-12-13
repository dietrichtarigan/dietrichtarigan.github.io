/** Longer side of a photo's smaller copy, in pixels. Sharp enough for one as wide as a phone. */
export const SMALL_SIDE = 1280;

export type Row = { from: number; to: number; height: number };

/** No photo is shown taller than this, so a single portrait still fits a laptop screen. */
const MAX_HEIGHT = 780;

/**
 * Arranges photos in rows that fill the width exactly, in their given order and
 * without cropping. Of all possible breaks it takes the ones that keep the rows
 * closest to one height, so no row is left half empty.
 */
export function arrangeRows(ratios: number[], width: number, gap: number): Row[] {
  const target = Math.min(Math.max(width * 0.3, 240), 420);
  // best[n]: the cheapest way to arrange the first n photos, and its last row.
  const best = [{ cost: 0, from: 0, height: 0 }];
  for (let to = 1; to <= ratios.length; to++) {
    let choice = { cost: Infinity, from: to - 1, height: 0 };
    let total = 0;
    for (let from = to - 1; from >= 0; from--) {
      total += ratios[from];
      const height = (width - gap * (to - from - 1)) / total;
      const cost = best[from].cost + Math.log(height / target) ** 2;
      if (cost < choice.cost) choice = { cost, from, height };
      if (height < target / 3) break; // more photos would only make it lower
    }
    best.push(choice);
  }

  const rows: Row[] = [];
  for (let to = ratios.length; to > 0; to = best[to].from) {
    rows.unshift({ from: best[to].from, to, height: Math.min(best[to].height, MAX_HEIGHT) });
  }
  return rows;
}
