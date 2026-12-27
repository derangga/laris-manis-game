// The places on the World 5 belt, in design units (design: dealSize and HypermarketShiftScreen).
import { isBig } from "@laris/game/deals";
import type { Item } from "@laris/game/customer";
import { scannerAt } from "../basket/belt";

export const RIBBON = { width: 46, height: 18 };
const HALF_MARK = 28;

type Good = Pick<Item, "kind" | "count" | "deal">;

function sizeOf({ kind, count = 1, deal }: Good, wide: boolean, two: boolean, withBig: boolean) {
  const bundle = count > 1;
  const big = isBig(kind);
  const size = () => {
    if (bundle) {
      if (wide) {
        return count > 3 ? 58 : 68;
      }
      return 54;
    }
    if (big) {
      return wide ? 82 : 74;
    }
    if (wide) {
      return withBig ? 66 : 76;
    }
    return two ? 64 : 56;
  };
  const piece = size();
  const step = Math.round(piece * 0.76);
  // Four or more pieces make two rows.
  const rows = count > 3 ? 2 : 1;
  const columns = rows > 1 ? Math.ceil(count / 2) : count;
  const tall = (piece * 80) / 78;
  const inner = piece + (columns - 1) * step;
  const least = () => {
    if (bundle || deal === "half") {
      return 84;
    }
    return big ? 74 : 56;
  };
  const width = Math.max(inner, least());
  const height = Math.round(tall + (rows - 1) * Math.round(piece * 0.52));
  // How far a ribbon is above the foot of its piece: high on one at the back.
  const ribbonAt = (back: boolean) => (back ? Math.round(tall - 22) : 8);
  const spots = Array.from({ length: count }, (_, i) => {
    const back = rows > 1 && i < columns;
    const column = back || rows < 2 ? i : i - columns;
    // The shorter front row stands in the middle of the back one.
    const shift = rows > 1 && !back ? ((columns - (count - columns)) * step) / 2 : 0;
    return {
      x: (width - inner) / 2 + shift + column * step,
      y: back ? 0 : height - tall,
      // Every third piece is free.
      ribbon: deal === "free" && i % 3 === 2 ? ribbonAt(back) : undefined,
    };
  });
  // From the right edge of the box to the right edge of the pieces.
  return { piece, width, height, spots, side: (width - inner) / 2 };
}

// From the bottom of the screen: 50 under the scanner, which is 54 x 92.
const scannerTop = (width: number) => 50 + Math.round((92 * width) / 54);

// The ½ mark beside the scanner, from the left and the bottom of the screen. Higher on a small
// phone, where the third item ends right under the design's place.
export function scannerMark(wide: boolean) {
  const { x, width } = scannerAt(wide);
  return { size: 24, left: x - 14, bottom: scannerTop(width) - (wide ? 39 : 19) };
}

// The ½ mark on an item, from the right and the top of its picture.
export const itemMark = ({ side }: { readonly side: number }) => ({
  size: HALF_MARK,
  right: side - 6,
  top: -7,
});

// The items in one row, each with how far its picture slides to the middle of the scanner.
export function dealRow(items: ReadonlyArray<Good>, wide: boolean) {
  const two = items.length < 3;
  const withBig = items.some(({ kind }) => isBig(kind));
  const left = wide ? 34 : 4;
  const gapOf = () => {
    if (wide) {
      return two ? 34 : 20;
    }
    return two ? 16 : 7;
  };
  const gap = gapOf();
  const scanner = scannerAt(wide);
  let x = left;
  const places = items.map((item) => {
    const size = sizeOf(item, wide, two, withBig);
    const place = {
      ...size,
      x,
      slide: Math.round(scanner.x + scanner.width / 2 - x - size.width / 2),
    };
    x += size.width + gap;
    return place;
  });
  return { left, gap, places };
}
