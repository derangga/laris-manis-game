// What is on the belt, and its places in design units (design: beltSize and MinimarketShiftScreen).
import type { Customer } from "@laris/game/customer";

// The item whose price the scan did not find, until it is found on the shelf.
export const searching = ({ items, missing }: Pick<Customer, "items" | "missing">) =>
  missing?.noPrice && !items[missing.item]?.revealed ? missing.item : undefined;

// Where the scanner stands, and where the belt ends behind it.
export function scannerAt(wide: boolean) {
  const width = wide ? 48 : 44;
  const x = wide ? 404 : 236;
  return { x, width, end: x + width + 6 };
}

// Where the pieces of one item stand. Four or five pieces make two rows.
export function beltSize(count: number, bundle: boolean, wide: boolean, two: boolean) {
  const size = () => {
    if (bundle) {
      if (wide) {
        return two ? 68 : 62;
      }
      return two ? 54 : 44;
    }
    if (wide) {
      return 76;
    }
    return two ? 64 : 56;
  };
  const piece = size();
  const step = Math.round(piece * (bundle && !wide && !two ? 0.73 : 0.76));
  const rows = count > 3 ? 2 : 1;
  const columns = rows > 1 ? Math.ceil(count / 2) : count;
  const tall = (piece * 80) / 78;
  const inner = piece + (columns - 1) * step;
  const width = Math.max(inner, bundle ? 84 : 56);
  const height = Math.round(tall + (rows - 1) * Math.round(piece * 0.52));
  const spots = Array.from({ length: count }, (_, i) => {
    const back = rows > 1 && i < columns;
    const column = back || rows < 2 ? i : i - columns;
    // The shorter front row stands in the middle of the back one.
    const shift = rows > 1 && !back ? ((columns - (count - columns)) * step) / 2 : 0;
    return {
      x: (width - inner) / 2 + shift + column * step,
      y: back ? 0 : height - tall,
    };
  });
  return { piece, width, height, spots };
}

// The items in one row, each with how far its picture slides to the middle of the scanner.
export function beltRow(items: ReadonlyArray<{ readonly count?: number }>, wide: boolean) {
  const two = items.length < 3;
  const left = wide ? 34 : 4;
  const gap = () => {
    if (wide) {
      return two ? 34 : 18;
    }
    return two ? 16 : 6;
  };
  const scanner = scannerAt(wide);
  let x = left;
  const places = items.map(({ count }) => {
    const size = beltSize(count ?? 1, count !== undefined, wide, two);
    const place = {
      ...size,
      x,
      slide: Math.round(scanner.x + scanner.width / 2 - x - size.width / 2),
    };
    x += size.width + gap();
    return place;
  });
  return { left, gap: gap(), places };
}
