import type { Drawing, Path } from "./format";

// The candy of Nenek's sum. Nobody buys it.
export const candy: Drawing = {
  box: [0, 6, 78, 50],
  paths: [
    { d: "M16 31L2 15C-1 24 -1 38 2 47ZM62 31L76 15C79 24 79 38 76 47Z", fill: "pink" },
    {
      d: "M62 31L77.500 24C78.500 31 78 41 76 47ZM16 31L0 38C0.300 42 1 45 2 47Z",
      fill: "pink-deep",
    },
    {
      d: "M12 31C12 42.6 24.09 52 39 52C53.91 52 66 42.6 66 31C66 19.4 53.91 10 39 10C24.09 10 12 19.4 12 31Z",
      fill: "pink",
    },
    {
      d: "M28 11.800C36 22 36 40 28 50.200C32 51.700 36 52.200 40 52C48 40 48 22 40 10C36 9.900 32 10.400 28 11.800Z",
      fill: "cream",
    },
    { d: "M50 12.200C60 15.500 66 23 66 31S58 48 48 51C56 40 57 24 50 12.200Z", fill: "pink-deep" },
    {
      d: "M19 26C20.500 22 23 19.500 26 18",
      stroke: { color: ["paper", 0.85], width: 4, cap: "round", join: "round" },
    },
  ],
};

const circle = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;

// The bubble of Nenek's sum, with the two circles that lead down to her. The screen puts the egg,
// the candy and the numbers on it. `small` is for a 640 x 360 screen.
export function thoughtBubble(small = false): Drawing {
  const [width, height, big, little] = small ? [204, 56, 20, 8] : [244, 64, 30, 16];
  const r = height / 2 - 1.5;
  const bubble = `M${1.5 + r} 1.5H${width - 1.5 - r}a${r} ${r} 0 0 1 0 ${r * 2}H${1.5 + r}a${r} ${r} 0 0 1 0 ${-r * 2}Z`;
  const paint: Omit<Path, "d"> = { fill: "paper", stroke: { color: "ink", width: 3 } };
  return {
    box: [0, 0, width, height + 31],
    paths: [
      { d: bubble, ...paint },
      { d: circle(big + 8.5, height + 11.5, 7, 6), ...paint },
      { d: circle(little + 5.5, height + 26, 4, 3.5), ...paint },
    ],
  };
}
