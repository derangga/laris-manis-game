import type { Drawing } from "./format";

// In the 84 x 96 spot of a stage, without its number and stars. The pivot is the circle's center.
export const stagePlayed: Drawing = {
  box: [0, 0, 84, 96],
  pivot: [42.0, 42.0],
  paths: [
    {
      d: "M4 71A46 15 0 1 0 96 71A46 15 0 1 0 4 71Z",
      fill: {
        kind: "radial",
        center: [50, 71],
        radius: [46, 15],
        stops: [
          [0, "shade-spot"],
          [1, ["shade-spot", 0]],
        ],
      },
    },
    { d: "M10 42A32 32 0 1 0 74 42A32 32 0 1 0 10 42Z", fill: "blue" },
    { d: "M13.11 39.5A29 29 0 1 0 70.89 39.5A29 29 0 0 1 13.11 39.5Z", fill: "blue-edge" },
    {
      d: "M11.5 42A30.5 30.5 0 1 0 72.5 42A30.5 30.5 0 1 0 11.5 42Z",
      stroke: { color: "ink", width: 3 },
    },
  ],
};

export const stageNext: Drawing = {
  box: [0, 0, 84, 96],
  pivot: [42.0, 42.0],
  paths: [
    {
      d: "M4 71A46 15 0 1 0 96 71A46 15 0 1 0 4 71Z",
      fill: {
        kind: "radial",
        center: [50, 71],
        radius: [46, 15],
        stops: [
          [0, "shade-spot"],
          [1, ["shade-spot", 0]],
        ],
      },
    },
    { d: "M6 42A36 36 0 1 0 78 42A36 36 0 1 0 6 42Z", fill: "red" },
    { d: "M9.09 39.5A33 33 0 1 0 74.91 39.5A33 33 0 0 1 9.09 39.5Z", fill: "red-edge" },
    {
      d: "M7.5 42A34.5 34.5 0 1 0 76.5 42A34.5 34.5 0 1 0 7.5 42Z",
      stroke: { color: "ink", width: 3 },
    },
  ],
};

export const stageLocked: Drawing = {
  box: [0, 0, 84, 96],
  pivot: [42.0, 42.0],
  paths: [
    {
      d: "M4 71A46 15 0 1 0 96 71A46 15 0 1 0 4 71Z",
      fill: {
        kind: "radial",
        center: [50, 71],
        radius: [46, 15],
        stops: [
          [0, "shade-spot"],
          [1, ["shade-spot", 0]],
        ],
      },
    },
    { d: "M10 42A32 32 0 1 0 74 42A32 32 0 1 0 10 42Z", fill: "key-off" },
    { d: "M13.11 39.5A29 29 0 1 0 70.89 39.5A29 29 0 0 1 13.11 39.5Z", fill: "key-off-edge" },
    {
      d: "M11.5 42A30.5 30.5 0 1 0 72.5 42A30.5 30.5 0 1 0 11.5 42Z",
      stroke: { color: "ink", width: 3 },
    },
    {
      d: "M37.88 30.58V27.38C37.88 25.1 39.72 23.25 42 23.25C44.28 23.25 46.12 25.1 46.12 27.38V30.58",
      stroke: { color: "key-off-ink", width: 2.75 },
    },
    {
      d: "M37.42 30.12H46.58C48.1 30.12 49.33 31.36 49.33 32.88V37.46C49.33 38.98 48.1 40.21 46.58 40.21H37.42C35.9 40.21 34.67 38.98 34.67 37.46V32.88C34.67 31.36 35.9 30.12 37.42 30.12Z",
      fill: "key-off-ink",
    },
  ],
};
