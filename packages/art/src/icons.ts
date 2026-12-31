import type { Drawing } from "./format";

export const iconBag: Drawing = {
  box: [0, 0, 18, 20],
  paths: [
    { d: "M2 6H16L17 19H1Z", fill: "red" },
    { d: "M5 8V5A4 4 0 0 1 13 5V8", stroke: { color: "ink", width: 2 } },
  ],
};

// The fingertip is at (14.5, 1).
export const tapHand: Drawing = {
  box: [0, -2, 48, 58],
  paths: [
    {
      d: "M10 6C10 0 19 0 19 6V24C20 20 27 20 27 25C28 22 35 22 35 27C37 25 43 26 43 31V40C43 50 36 55 27 55C18 55 14 50 10 43L4 34C1 29 7 25 11 30Z",
      fill: "paper",
      stroke: { color: "ink", width: 3, join: "round" },
    },
    {
      d: "M19 24V33M27 26V33M35 28V34",
      fill: "ink",
      stroke: { color: "ink", width: 2.4, cap: "round" },
    },
  ],
};
