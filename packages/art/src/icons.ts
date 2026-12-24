import type { Drawing } from "./format";

export const iconBag: Drawing = {
  box: [0, 0, 18, 20],
  pivot: [9, 10],
  paths: [
    { d: "M2 6H16L17 19H1Z", fill: "red" },
    { d: "M5 8V5A4 4 0 0 1 13 5V8", stroke: { color: "ink", width: 2 } },
  ],
};

export const iconClock: Drawing = {
  box: [0, 0, 18, 18],
  pivot: [9, 9],
  paths: [
    {
      d: "M1.5 9C1.5 13.14 4.86 16.5 9 16.5C13.14 16.5 16.5 13.14 16.5 9C16.5 4.86 13.14 1.5 9 1.5C4.86 1.5 1.5 4.86 1.5 9Z",
      stroke: { color: "ink", width: 2.4, cap: "round" },
    },
    { d: "M9 5V9L12 11", stroke: { color: "ink", width: 2.4, cap: "round" } },
  ],
};

export const iconPause: Drawing = {
  box: [0, 0, 20, 20],
  pivot: [10, 10],
  paths: [
    {
      d: "M4.5 2H6.5C7.33 2 8 2.67 8 3.5V16.5C8 17.33 7.33 18 6.5 18H4.5C3.67 18 3 17.33 3 16.5V3.5C3 2.67 3.67 2 4.5 2Z",
      fill: "ink",
    },
    {
      d: "M13.5 2H15.5C16.33 2 17 2.67 17 3.5V16.5C17 17.33 16.33 18 15.5 18H13.5C12.67 18 12 17.33 12 16.5V3.5C12 2.67 12.67 2 13.5 2Z",
      fill: "ink",
    },
  ],
};

// The pivot is the fingertip.
export const tapHand: Drawing = {
  box: [0, -2, 48, 58],
  pivot: [14.5, 1],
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
