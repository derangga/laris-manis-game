import "./later-colors";
import type { ColorName } from "./colors";
import type { Drawing } from "./format";

// 52 high. The belt runs out to the left and ends rounded on the right.
export const conveyorBelt = (width: number): Drawing => ({
  box: [0, 0, width, 52],
  pivot: [0, 52],
  paths: [
    // The mockup cuts both shadows off at the edge of the drawing.
    { d: `M0 46H${width}V52H0Z`, fill: ["wood-shadow", 0.35] },
    { d: `M0 2H${width - 10}Q${width} 2 ${width} 12V42H0Z`, fill: "belt" },
    {
      // The seams of the belt, one every 26.
      d: Array.from(
        { length: Math.ceil(width / 26) },
        (_, i) => `M${i * 26 + 12} 3L${i * 26 + 4} 41`,
      ).join(""),
      stroke: { color: "belt-light", width: 2.4 },
    },
    { d: `M0 3.5H${width - 11}`, stroke: { color: "belt-light", width: 3 } },
    { d: `M0 40H${width}V47Q${width} 50 ${width - 4} 50H0Z`, fill: "tray" },
    { d: `M0 46H${width}V47Q${width} 50 ${width - 4} 50H0Z`, fill: "tray-shade" },
  ],
});

// The scanner without its lamp and its screen. The price or the "?" is the screen's own text,
// 20 high, centred on x 27 with its baseline at 25.5.
export const scannerBody: Drawing = {
  box: [0, 0, 54, 92],
  pivot: [27, 92],
  paths: [
    {
      d: "M0 88A30 6 0 0 1 54 84.4V91.6A30 6 0 0 1 52.4 92H7.6A30 6 0 0 1 0 88Z",
      fill: ["belt-shade", 0.45],
    },
    { d: "M20 30H36V60H20Z", fill: "tray-shade" },
    { d: "M30 30H36V60H30Z", fill: ["ink", 0.18] },
    {
      d: "M11 54H43A7 7 0 0 1 50 61V81A7 7 0 0 1 43 88H11A7 7 0 0 1 4 81V61A7 7 0 0 1 11 54Z",
      fill: "tray",
    },
    {
      d: "M40 54H43A7 7 0 0 1 50 61V81A7 7 0 0 1 43 88H38C42 78 43 64 40 54Z",
      fill: "tray-shade",
    },
    {
      d: "M13 60H32A4 4 0 0 1 36 64V77A4 4 0 0 1 32 81H13A4 4 0 0 1 9 77V64A4 4 0 0 1 13 60Z",
      fill: "belt-shade",
    },
    {
      d: "M9.5 1.5H44.5A8 8 0 0 1 52.5 9.5V26.5A8 8 0 0 1 44.5 34.5H9.5A8 8 0 0 1 1.5 26.5V9.5A8 8 0 0 1 9.5 1.5Z",
      fill: "panel",
      stroke: { color: "ink", width: 3 },
    },
  ],
};

// "patience-good" once it shows a price, else "red".
export const scannerLight = (color: ColorName): Drawing => ({
  box: [0, 0, 54, 92],
  pivot: [27, 92],
  paths: [
    {
      d: "M14 63H31A2 2 0 0 1 33 65V76A2 2 0 0 1 31 78H14A2 2 0 0 1 12 76V65A2 2 0 0 1 14 63Z",
      fill: color,
    },
    { d: "M13 70.5H32", stroke: { color: ["paper", 0.85], width: 2.4, cap: "round" } },
  ],
});

// "answer-right" with a price, "tag-hidden" with the "?", "key-soft" when empty.
export const scannerScreen = (color: ColorName): Drawing => ({
  box: [0, 0, 54, 92],
  pivot: [27, 92],
  paths: [
    {
      d: "M10 6H44A4 4 0 0 1 48 10V26A4 4 0 0 1 44 30H10A4 4 0 0 1 6 26V10A4 4 0 0 1 10 6Z",
      fill: color,
    },
  ],
});

// On the tag of an item whose price is on the shelf.
export const magnifier: Drawing = {
  box: [0, 0, 24, 24],
  pivot: [12, 12],
  paths: [
    {
      d: "M3.5 10a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0 -13 0Z",
      fill: "paper",
      stroke: { color: "ink", width: 3.4 },
    },
    { d: "M15 15L21 21", stroke: { color: "ink", width: 4.4, cap: "round" } },
  ],
};

// The clear wrap of a bundle, under its pieces: `width` and `height` are of the pieces together.
export function bundleWrap(width: number, height: number): Drawing {
  const top = height * 0.3;
  // A rectangle with corners of radius `r`, `inset` inside the wrap's edge.
  const ring = (inset: number, r: number) => {
    const [left, right] = [inset - 2, width + 2 - inset];
    const [up, down] = [top + inset, height + 3 - inset];
    return `M${left + r} ${up}H${right - r}A${r} ${r} 0 0 1 ${right} ${up + r}V${down - r}A${r} ${r} 0 0 1 ${right - r} ${down}H${left + r}A${r} ${r} 0 0 1 ${left} ${down - r}V${up + r}A${r} ${r} 0 0 1 ${left + r} ${up}Z`;
  };
  return {
    box: [-2, top, width + 4, height + 3 - top],
    pivot: [width / 2, height],
    paths: [
      { d: ring(0, 9), fill: ["paper", 0.28] },
      { d: ring(1, 8), stroke: { color: ["paper", 0.6], width: 2 } },
    ],
  };
}
