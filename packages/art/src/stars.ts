import type { Drawing } from "./format";

// `size` is the width on screen in pixels. A small star gets a thicker outline.
export function star(size: number): Drawing {
  const outline = size < 40 ? 24 : 7 + 600 / size;
  return {
    box: [0, 0, 100, 100],
    pivot: [50, 50],
    paths: [
      {
        d: "M50.0 14.0L62.6 36.6L88.0 41.6L70.4 60.6L73.5 86.4L50.0 75.5L26.5 86.4L29.6 60.6L12.0 41.6L37.4 36.6Z",
        fill: "ink",
        stroke: { color: "ink", width: outline, join: "round" },
      },
      {
        d: "M50.0 14.0L62.6 36.6L88.0 41.6L70.4 60.6L73.5 86.4L50.0 75.5L26.5 86.4L29.6 60.6L12.0 41.6L37.4 36.6Z",
        fill: "smile",
        stroke: { color: "smile", width: 7, join: "round" },
      },
      {
        d: "M50 14L59.900 36L90 41L68 60L74 86L50 74C62 66 64 36 50 14Z",
        fill: "star-shade",
        stroke: { color: "star-shade", width: 5, join: "round" },
        opacity: 0.55,
      },
      {
        d: "M27 45L40 43L45 32",
        stroke: { color: "paper", width: 6, cap: "round", join: "round" },
      },
    ],
  };
}

// `size` is the width on screen in pixels. A small star gets a thicker outline.
export function starEmpty(size: number): Drawing {
  const outline = size < 40 ? 24 : 7 + 600 / size;
  return {
    box: [0, 0, 100, 100],
    pivot: [50, 50],
    paths: [
      {
        d: "M50.0 14.0L62.6 36.6L88.0 41.6L70.4 60.6L73.5 86.4L50.0 75.5L26.5 86.4L29.6 60.6L12.0 41.6L37.4 36.6Z",
        fill: "ink",
        stroke: { color: "ink", width: outline, join: "round" },
      },
      {
        d: "M50.0 14.0L62.6 36.6L88.0 41.6L70.4 60.6L73.5 86.4L50.0 75.5L26.5 86.4L29.6 60.6L12.0 41.6L37.4 36.6Z",
        fill: "star-empty",
        stroke: { color: "star-empty", width: 7, join: "round" },
      },
    ],
  };
}

export const starGold: Drawing = {
  box: [0, 0, 100, 100],
  pivot: [50, 50],
  paths: [
    {
      d: "M30 72L20 104L35 98L43 110L52 78Z",
      fill: "blue",
      stroke: { color: "ink", width: 5, join: "round" },
    },
    {
      d: "M70 72L80 104L65 98L57 110L48 78Z",
      fill: "blue-shade",
      stroke: { color: "ink", width: 5, join: "round" },
    },
    {
      d: "M90.0 46.0 A11.500 11.500 0 0 1 84.6 66.0 A11.500 11.500 0 0 1 70.0 80.6 A11.500 11.500 0 0 1 50.0 86.0 A11.500 11.500 0 0 1 30.0 80.6 A11.500 11.500 0 0 1 15.4 66.0 A11.500 11.500 0 0 1 10.0 46.0 A11.500 11.500 0 0 1 15.4 26.0 A11.500 11.500 0 0 1 30.0 11.4 A11.500 11.500 0 0 1 50.0 6.0 A11.500 11.500 0 0 1 70.0 11.4 A11.500 11.500 0 0 1 84.6 26.0 A11.500 11.500 0 0 1 90.0 46.0Z",
      fill: "red",
      stroke: { color: "ink", width: 5, join: "round" },
    },
    {
      d: "M18 46C18 63.67 32.33 78 50 78C67.67 78 82 63.67 82 46C82 28.33 67.67 14 50 14C32.33 14 18 28.33 18 46Z",
      fill: "cream",
      stroke: { color: "ink", width: 3.5 },
    },
    {
      d: "M50.0 22.0L57.8 36.3L73.8 39.3L62.6 51.1L64.7 67.2L50.0 60.2L35.3 67.2L37.4 51.1L26.2 39.3L42.2 36.3Z",
      fill: "ink",
      stroke: { color: "ink", width: 13, join: "round" },
    },
    {
      d: "M50.0 22.0L57.8 36.3L73.8 39.3L62.6 51.1L64.7 67.2L50.0 60.2L35.3 67.2L37.4 51.1L26.2 39.3L42.2 36.3Z",
      fill: "smile",
      stroke: { color: "smile", width: 5.5, join: "round" },
    },
    {
      d: "M40.7 45C40.7 46.55 41.95 47.8 43.5 47.8C45.05 47.8 46.3 46.55 46.3 45C46.3 43.45 45.05 42.2 43.5 42.2C41.95 42.2 40.7 43.45 40.7 45Z",
      fill: "ink",
    },
    {
      d: "M53.7 45C53.7 46.55 54.95 47.8 56.5 47.8C58.05 47.8 59.3 46.55 59.3 45C59.3 43.45 58.05 42.2 56.5 42.2C54.95 42.2 53.7 43.45 53.7 45Z",
      fill: "ink",
    },
    { d: "M44 52C46.500 57 53.500 57 56 52", stroke: { color: "ink", width: 3, cap: "round" } },
  ],
};
