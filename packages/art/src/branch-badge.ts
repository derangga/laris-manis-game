import "./later-colors";
import { badge } from "./badge";
import type { Drawing } from "./format";

// Jagoan Cabang: three shops along the road, with the ribbons, the rosette and the shine of World 1's badge.
export const branchBadge: Drawing = {
  box: [0, 0, 200, 200],
  pivot: [100, 100],
  paths: [
    ...badge.paths.slice(0, 3),
    {
      d: "M38 92A62 62 0 1 0 162 92A62 62 0 1 0 38 92Z",
      fill: "sky-low",
      stroke: { color: "ink", width: 5 },
    },
    {
      d: "M40.55 100.1C62.78 82.3 83.14 84.89 100 98C119.87 83.55 139.75 83.78 159.62 98.71A60 60 0 0 1 40.55 100.1Z",
      fill: "hill-near",
    },
    {
      d: "M46.14 118.45C76.98 109.31 121.56 109.18 154.03 118.08A60 60 0 0 1 46.14 118.45Z",
      fill: "field",
    },
    {
      d: "M58 118C70 138 88 108 100 124C112 140 130 142 142 114",
      stroke: { color: "road-edge", width: 12, cap: "round", join: "round" },
    },
    {
      d: "M58 118C70 138 88 108 100 124C112 140 130 142 142 114",
      stroke: { color: "ground-far", width: 8, cap: "round", join: "round" },
    },
    {
      d: "M58 118C70 138 88 108 100 124C112 140 130 142 142 114",
      stroke: { color: "blue", width: 3, cap: "round", join: "round", dash: [1, 7] },
    },
    { d: "M49.88 67.4L82.12 67.4L82.12 88.48L49.88 88.48Z", fill: "town-a" },
    { d: "M75.92 67.4L82.12 67.4L82.12 88.48L75.92 88.48Z", fill: ["ink", 0.1] },
    { d: "M56.08 76.08L64.76 76.08L64.76 88.48L56.08 88.48Z", fill: "house-a-door" },
    { d: "M68.48 76.08L77.16 76.08L77.16 82.9L68.48 82.9Z", fill: "town-window" },
    { d: "M47.4 59.96L54.84 59.96L54.84 66.78A3.72 3.1 0 0 1 47.4 66.78Z", fill: "sogan" },
    { d: "M54.84 59.96L62.28 59.96L62.28 66.78A3.72 3.1 0 0 1 54.84 66.78Z", fill: "cream" },
    { d: "M62.28 59.96L69.72 59.96L69.72 66.78A3.72 3.1 0 0 1 62.28 66.78Z", fill: "sogan" },
    { d: "M69.72 59.96L77.16 59.96L77.16 66.78A3.72 3.1 0 0 1 69.72 66.78Z", fill: "cream" },
    { d: "M77.16 59.96L84.6 59.96L84.6 66.78A3.72 3.1 0 0 1 77.16 66.78Z", fill: "sogan" },
    {
      d: "M47.4 59.96L84.6 59.96",
      stroke: { color: "gold", width: 1.86, cap: "round", join: "round" },
    },
    { d: "M117.88 65.4L150.12 65.4L150.12 86.48L117.88 86.48Z", fill: "town-c" },
    { d: "M143.92 65.4L150.12 65.4L150.12 86.48L143.92 86.48Z", fill: ["ink", 0.1] },
    { d: "M124.08 74.08L132.76 74.08L132.76 86.48L124.08 86.48Z", fill: "house-a-door" },
    { d: "M136.48 74.08L145.16 74.08L145.16 80.9L136.48 80.9Z", fill: "town-window" },
    { d: "M115.4 57.96L122.84 57.96L122.84 64.78A3.72 3.1 0 0 1 115.4 64.78Z", fill: "sogan" },
    { d: "M122.84 57.96L130.28 57.96L130.28 64.78A3.72 3.1 0 0 1 122.84 64.78Z", fill: "cream" },
    { d: "M130.28 57.96L137.72 57.96L137.72 64.78A3.72 3.1 0 0 1 130.28 64.78Z", fill: "sogan" },
    { d: "M137.72 57.96L145.16 57.96L145.16 64.78A3.72 3.1 0 0 1 137.72 64.78Z", fill: "cream" },
    { d: "M145.16 57.96L152.6 57.96L152.6 64.78A3.72 3.1 0 0 1 145.16 64.78Z", fill: "sogan" },
    {
      d: "M115.4 57.96L152.6 57.96",
      stroke: { color: "gold", width: 1.86, cap: "round", join: "round" },
    },
    { d: "M81.8 51L118.2 51L118.2 74.8L81.8 74.8Z", fill: "town-b" },
    { d: "M111.2 51L118.2 51L118.2 74.8L111.2 74.8Z", fill: ["ink", 0.1] },
    { d: "M88.8 60.8L98.6 60.8L98.6 74.8L88.8 74.8Z", fill: "house-a-door" },
    { d: "M102.8 60.8L112.6 60.8L112.6 68.5L102.8 68.5Z", fill: "town-window" },
    { d: "M79 42.6L87.4 42.6L87.4 50.3A4.2 3.5 0 0 1 79 50.3Z", fill: "sogan" },
    { d: "M87.4 42.6L95.8 42.6L95.8 50.3A4.2 3.5 0 0 1 87.4 50.3Z", fill: "cream" },
    { d: "M95.8 42.6L104.2 42.6L104.2 50.3A4.2 3.5 0 0 1 95.8 50.3Z", fill: "sogan" },
    { d: "M104.2 42.6L112.6 42.6L112.6 50.3A4.2 3.5 0 0 1 104.2 50.3Z", fill: "cream" },
    { d: "M112.6 42.6L121 42.6L121 50.3A4.2 3.5 0 0 1 112.6 50.3Z", fill: "sogan" },
    { d: "M79 42.6L121 42.6", stroke: { color: "gold", width: 2.1, cap: "round", join: "round" } },
    {
      d: "M84 136A16 16 0 1 0 116 136A16 16 0 1 0 84 136Z",
      fill: "coin-side",
      stroke: { color: "coin-line", width: 2.5 },
    },
    {
      d: "M84 133A16 16 0 1 0 116 133A16 16 0 1 0 84 133Z",
      fill: "smile",
      stroke: { color: "coin-line", width: 2.5 },
    },
    {
      d: "M102.5 139.5L102.5 127L94.5 135.5L106 135.5",
      stroke: { color: "coin-line", width: 3, cap: "round", join: "round" },
    },
    ...badge.paths.slice(-1),
  ],
};
