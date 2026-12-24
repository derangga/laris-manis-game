import type { Drawing } from "./format";

// Turns around its root. Drawn first.
export const oyenTail: Drawing = {
  box: [99, 73, 26, 36],
  pivot: [104, 104],
  paths: [
    {
      d: "M104 104C122 104 124 86 114 78",
      stroke: { color: "oyen-tail", width: 10, cap: "round" },
    },
  ],
};

export const oyenBody: Drawing = {
  box: [0, 0, 118, 118],
  pivot: [59, 118],
  paths: [
    { d: "M42 112C38 78 50 60 74 60S112 78 106 112Z", fill: "oyen" },
    {
      d: "M44 14L56 28H40ZM104 14L92 28H108Z",
      fill: "oyen",
      stroke: { color: "oyen", width: 8, join: "round" },
    },
    { d: "M90 64C104 74 110 92 106 112H88C98 96 98 78 90 64Z", fill: "oyen-shade-body" },
    {
      d: "M37 44C37 60.57 53.57 74 74 74C94.43 74 111 60.57 111 44C111 27.43 94.43 14 74 14C53.57 14 37 27.43 37 44Z",
      fill: "oyen",
    },
    { d: "M88 17C122 26 120 68 84 73C108 62 110 34 88 17Z", fill: "oyen-shade-face" },
    {
      d: "M74 17V28M62 19L64 28M86 19L84 28M39 42H48M41 51L49 49M109 42H100M107 51L99 49",
      fill: "ink",
      stroke: { color: "oyen-stripe", width: 5, cap: "round" },
    },
    {
      d: "M58 56C58 62.08 65.16 67 74 67C82.84 67 90 62.08 90 56C90 49.92 82.84 45 74 45C65.16 45 58 49.92 58 56Z",
      fill: "cream",
    },
    {
      d: "M70 50H78L74 55ZM74 55C72 60 67 60 66 57M74 55C76 60 81 60 82 57",
      fill: "face-mouth",
      stroke: { color: "face-mouth", width: 2.4, cap: "round", join: "round" },
    },
    {
      d: "M50 76C50 80.42 54.48 84 60 84C65.52 84 70 80.42 70 76C70 71.58 65.52 68 60 68C54.48 68 50 71.58 50 76Z",
      fill: "oyen",
    },
  ],
};

// Drawn last, so they can blink.
export const oyenEyes: Drawing = {
  box: [54, 36, 40, 14],
  pivot: [74, 43],
  paths: [
    {
      d: "M54 43C54 46.59 56.24 49.5 59 49.5C61.76 49.5 64 46.59 64 43C64 39.41 61.76 36.5 59 36.5C56.24 36.5 54 39.41 54 43Z",
      fill: "face-eye",
    },
    {
      d: "M84 43C84 46.59 86.24 49.5 89 49.5C91.76 49.5 94 46.59 94 43C94 39.41 91.76 36.5 89 36.5C86.24 36.5 84 39.41 84 43Z",
      fill: "face-eye",
    },
    {
      d: "M59 40C59 41.1 59.9 42 61 42C62.1 42 63 41.1 63 40C63 38.9 62.1 38 61 38C59.9 38 59 38.9 59 40Z",
      fill: "paper",
    },
    {
      d: "M89 40C89 41.1 89.9 42 91 42C92.1 42 93 41.1 93 40C93 38.9 92.1 38 91 38C89.9 38 89 38.9 89 40Z",
      fill: "paper",
    },
  ],
};

// In Oyen's coordinates.
export const oyenPool: Drawing = {
  box: [-4, 98, 136, 28],
  pivot: [64, 112],
  paths: [
    {
      d: "M-4 112A68 14 0 1 0 132 112A68 14 0 1 0 -4 112Z",
      fill: {
        kind: "radial",
        center: [64, 112],
        radius: [68, 14],
        stops: [
          [0, "shade-bag"],
          [1, ["shade-bag", 0]],
        ],
      },
    },
  ],
};
