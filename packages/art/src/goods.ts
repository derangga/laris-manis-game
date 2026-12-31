import type { Drawing } from "./format";

export const egg: Drawing = {
  box: [0, 0, 78, 80],
  paths: [
    { d: "M39 10C56 10 66 34 66 50A27 26 0 0 1 12 50C12 34 22 10 39 10Z", fill: "egg" },
    { d: "M52 16C61 26 66 40 66 50A27 26 0 0 1 32 75C54 70 60 40 52 16Z", fill: "egg-shade" },
    { d: "M26 32C28 25 32 21 35 20", stroke: { color: "cream", width: 5, cap: "round" } },
  ],
};
