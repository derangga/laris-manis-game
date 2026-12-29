import "./later-colors";
import type { Drawing } from "./format";

// The round mark of an item with a discount in percent. The digits are lines, as a drawing has no text.
const percentDrawing = (digits: string, sign: string): Drawing => ({
  box: [0, 0, 40, 40],
  pivot: [20, 20],
  paths: [
    {
      d: "M1.5 20A18.5 18.5 0 1 0 38.5 20 18.5 18.5 0 1 0 1.5 20Z",
      fill: "red",
      stroke: { color: "ink", width: 3 },
    },
    { d: digits, stroke: { color: "paper", width: 2.6, cap: "round", join: "round" } },
    { d: sign, stroke: { color: "paper", width: 1.9, cap: "round" } },
  ],
});

// The % after two wide digits.
const SIGN_AFTER_WIDE =
  "M25.9 16.2A1.9 1.9 0 1 0 29.7 16.2 1.9 1.9 0 1 0 25.9 16.2M30.1 23.8A1.9 1.9 0 1 0 33.9 23.8 1.9 1.9 0 1 0 30.1 23.8M33.1 13.8L26.7 26.2";

const PERCENTS = {
  10: percentDrawing(
    "M7.4 16.5L10.9 14V26.5M15 20C15 11.5 21 11.5 21 20C21 28.8 15 28.8 15 20Z",
    "M24.7 16.2A1.9 1.9 0 1 0 28.5 16.2 1.9 1.9 0 1 0 24.7 16.2M28.9 23.8A1.9 1.9 0 1 0 32.7 23.8 1.9 1.9 0 1 0 28.9 23.8M31.9 13.8L25.5 26.2",
  ),
  25: percentDrawing(
    "M6.4 16.5C7 12.5 12.1 12.5 12.1 17C12.1 20 7.8 23 6.1 26.5H12.1M21.7 13.5H17.1L16.6 19.5C18.8 17.8 22.2 18.5 22.2 22.3C22.2 27 17.5 27.8 16.2 25",
    SIGN_AFTER_WIDE,
  ),
  50: percentDrawing(
    "M11.6 13.5H7L6.5 19.5C8.7 17.8 12.1 18.5 12.1 22.3C12.1 27 7.4 27.8 6.1 25M16.2 20C16.2 11.5 22.2 11.5 22.2 20C22.2 28.8 16.2 28.8 16.2 20Z",
    SIGN_AFTER_WIDE,
  ),
};

export const percentMark = (percent: keyof typeof PERCENTS): Drawing => PERCENTS[percent];

// A cowrie shell, the money for some prices in Bali.
export const shell: Drawing = {
  box: [-15, -14, 30, 28],
  pivot: [0, 0],
  paths: [
    {
      d: "M0 10C-6 10 -14 2 -14 -4C-14 -11 -6 -13 0 -13S14 -11 14 -4C14 2 6 10 0 10Z",
      fill: "seashell",
    },
    { d: "M4 -13C10 -12.5 14 -10 14 -4C14 2 6 10 0 10C6 4 8 -4 4 -13Z", fill: "seashell-shade" },
    {
      d: "M0 8L-9 -6M0 8L-4 -10M0 8L4 -10M0 8L9 -6",
      stroke: { color: "seashell-line", width: 1.8, cap: "round", join: "round" },
    },
    { d: "M-4.5 8H4.5L3 13H-3Z", fill: "seashell-shade" },
  ],
};

// The head of Pak Dalang's mouse deer puppet, in front of what it says.
export const mouseDeer: Drawing = {
  box: [-46, -58, 60, 60],
  pivot: [-16, -28],
  paths: [
    { d: "M-14 8C-22 -6 -26 -22 -20 -34C-12 -42 4 -40 8 -30C10 -20 2 -10 4 4Z", fill: "puppet" },
    { d: "M-20 -34C-32 -34 -42 -28 -44 -22C-40 -16 -28 -14 -18 -16Z", fill: "puppet" },
    { d: "M-45.4 -23A3.4 3.4 0 1 0 -38.6 -23 3.4 3.4 0 1 0 -45.4 -23Z", fill: "ink" },
    { d: "M-8 -38C-12 -52 -4 -60 4 -60C8 -52 6 -42 0 -36Z", fill: "puppet-shade" },
    { d: "M-21 -27A4 5 0 1 0 -13 -27 4 5 0 1 0 -21 -27Z", fill: "ink" },
  ],
};
