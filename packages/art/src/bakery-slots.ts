// Where the pieces lie on a tray and in the packing box, in CSS pixels. No drawing, so the 3D look
// can use it without the paths.
// Where a piece of bread lies: the top left of its goods box, `size` wide.
export type Slot = { readonly x: number; readonly y: number; readonly size: number };

// The 1 to 9 pieces on a tray, five to a row.
export function traySlots(count: number, width: number): ReadonlyArray<Slot> {
  const size = Math.min(width > 90 ? 18 : 16, (width - 8) / 5);
  const left = (width - size * Math.min(5, count)) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: left + (i % 5) * size,
    y: (count > 5 ? 4 : 12) + Math.floor(i / 5) * (size + 1),
    size,
  }));
}

// Ten places in two groups of five.
export const placeLeft = (i: number, cell: number) => 8 + i * (cell + 2) + (i > 4 ? 6 : 0);

export function packingSlots(width: number): ReadonlyArray<Slot> {
  const cell = (width - 40) / 10;
  const size = Math.min(width > 400 ? 38 : 24, cell);
  return Array.from({ length: 10 }, (_, i) => ({
    x: placeLeft(i, cell) + (cell - size) / 2,
    y: 28 - size * 0.515,
    size,
  }));
}
