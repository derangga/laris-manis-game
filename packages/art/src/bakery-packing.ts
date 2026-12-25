// Trays, boxes, the plate and the name sign. The mockup draws these with CSS, so the sizes are its CSS pixels.
import "./later-colors";
import type { Color, Drawing, Path } from "./format";

// Where a piece of bread lies: the top left of its goods box, `size` wide.
export type Slot = { readonly x: number; readonly y: number; readonly size: number };

function rounded(x: number, y: number, width: number, height: number, radius: number) {
  const corner = `A${radius} ${radius} 0 0 1`;
  return `M${x + radius} ${y}H${x + width - radius}${corner} ${x + width} ${y + radius}V${y + height - radius}${corner} ${x + width - radius} ${y + height}H${x + radius}${corner} ${x} ${y + height - radius}V${y + radius}${corner} ${x + radius} ${y}Z`;
}

const box = (width: number, height: number, paths: ReadonlyArray<Path>): Drawing => ({
  box: [0, 0, width, height],
  pivot: [width / 2, height],
  paths,
});

const slab = (
  [x, y, width, height]: readonly [number, number, number, number],
  radius: number,
  fill: Color,
): Path => ({ d: rounded(x, y, width, height, radius), fill });

// A metal tray, 37 high on a 4px edge. The box also holds the blurred shadow, three deviations out.
export const breadTray = (width: number): Drawing => ({
  box: [-7, -3, width + 22, 59],
  pivot: [width / 2, 41],
  paths: [
    { ...slab([4, 8, width, 37], 7, "shade-tag"), blur: 3.5 },
    slab([0, 4, width, 37], 7, "tray-shade"),
    slab([0, 0, width, 37], 7, "tray"),
    slab([3, 3, width - 6, 31], 4, "tray-inside"),
  ],
});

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
const placeLeft = (i: number, cell: number) => 8 + i * (cell + 2) + (i > 4 ? 6 : 0);

// The packing box, 280 or 446 wide. It turns green when it holds ten and closes.
export function packingBox(width: number, closed = false): Drawing {
  const cell = (width - 40) / 10;
  return box(width, 60, [
    slab([0, 4, width, 56], 10, "pink-shade"),
    slab([0, 0, width, 56], 10, "ink"),
    slab([3, 3, width - 6, 50], 7, closed ? "patience-good" : "box-inside"),
    {
      d: `M3 15V10A7 7 0 0 1 10 3H${width - 10}A7 7 0 0 1 ${width - 3} 10V15A7 7 0 0 0 ${width - 10} 8H10A7 7 0 0 0 3 15Z`,
      fill: ["face-mouth", 0.2],
    },
    ...Array.from({ length: 10 }, (_, i) => slab([placeLeft(i, cell), 8, cell, 40], 6, "box")),
  ]);
}

export function packingSlots(width: number): ReadonlyArray<Slot> {
  const cell = (width - 40) / 10;
  const size = Math.min(width > 400 ? 38 : 24, cell);
  return Array.from({ length: 10 }, (_, i) => ({
    x: placeLeft(i, cell) + (cell - size) / 2,
    y: 28 - size * 0.515,
    size,
  }));
}

// A full box of ten that is still open, under a bread group.
export function openBox(width: number, height: number): Drawing {
  const right = width - 5;
  const low = height - 9;
  return box(width, height, [
    slab([0, 0, width, height], 5, "box"),
    {
      d: `M${right} 5L${width - 1.5} 1.5A5 5 0 0 1 ${width} 5V${height - 5}L${right} ${low}Z`,
      fill: "box-shade",
    },
    {
      d: `M0 ${height - 5}L5 ${low}H${right}L${width} ${height - 5}A5 5 0 0 1 ${right} ${height}H5A5 5 0 0 1 0 ${height - 5}Z`,
      fill: "pink",
    },
    { d: `M5 5H${right}V${low}H5Z`, fill: "box-inside" },
  ]);
}

// The plate under the loose pieces of a bread group, `height` high.
export const plate = (width: number, height: number): Drawing =>
  box(width, height + 4, [
    slab([0, 4, width, height], 8, "tray-shade"),
    slab([0, 0, width, height], 8, "tray"),
    slab([0, 0, width - 5, height - 5], 8, "tray-inside"),
  ]);

// The yellow sign under a new character's name. The name is live text.
export const nameSign = (width: number): Drawing =>
  box(width, 30, [
    {
      d: rounded(1.5, 1.5, width - 3, 27, 6.5),
      fill: "smile",
      stroke: { color: "ink", width: 3 },
    },
  ]);

// A closed box of 10.
export const giftBox: Drawing = {
  box: [0, -4, 64, 50],
  pivot: [32, 44],
  paths: [
    { d: "M4 14H60V44H4Z", fill: "box" },
    { d: "M48 14H60V44H48Z", fill: "box-shade" },
    { d: "M1 4H63V16H1Z", fill: "box" },
    { d: "M50 4H63V16H50Z", fill: "box-shade" },
    { d: "M1 14H63V17H1Z", fill: "box-inside" },
    { d: "M28 4H36V44H28Z", fill: "pink" },
    {
      d: "M32 5C24 -6 14 -2 18 4C21 8 28 6 32 5ZM32 5C40 -6 50 -2 46 4C43 8 36 6 32 5Z",
      fill: "pink-shade",
    },
    {
      d: "M28.4 4C28.4 5.99 30.01 7.6 32 7.6C33.99 7.6 35.6 5.99 35.6 4C35.6 2.01 33.99 0.4 32 0.4C30.01 0.4 28.4 2.01 28.4 4Z",
      fill: "pink",
    },
  ],
};
