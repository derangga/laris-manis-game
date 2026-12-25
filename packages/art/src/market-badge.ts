import "./later-colors";
import { badge } from "./badge";
import type { Drawing, Path } from "./format";

const middle: ReadonlyArray<Path> = [
  { d: "M41 108C62 92 84 100 104 98S146 92 159 104A60 60 0 0 1 41 108Z", fill: "ground-far" },
  { d: "M56 60H62V122H56ZM138 60H144V122H138Z", fill: "bamboo" },
  { d: "M60 60H62V122H60ZM142 60H144V122H142Z", fill: "bamboo-shade" },
  { d: "M48.0 50H65.3V66A8.670 7.500 0 0 1 48.0 66Z", fill: "tarp" },
  { d: "M65.3 50H82.7V66A8.670 7.500 0 0 1 65.3 66Z", fill: "cream" },
  { d: "M82.7 50H100.0V66A8.670 7.500 0 0 1 82.7 66Z", fill: "tarp" },
  { d: "M100.0 50H117.4V66A8.670 7.500 0 0 1 100.0 66Z", fill: "cream" },
  { d: "M117.4 50H134.7V66A8.670 7.500 0 0 1 117.4 66Z", fill: "tarp" },
  { d: "M134.7 50H152.0V66A8.670 7.500 0 0 1 134.7 66Z", fill: "cream" },
  { d: "M62 40H138L152 52H48Z", fill: "tarp-shade" },
  {
    d: "M81.64 77.52C73.36 83.96 69.68 95 73.36 103.28 77.04 104.2 78.88 102.36 78.88 99.6 77.04 92.24 79.8 84.88 85.32 79.36Z",
    fill: "banana",
    stroke: { color: "banana-line", width: 1.38 },
  },
  {
    d: "M82.56 77.52C78.88 86.72 78.88 97.76 84.4 106.04 88.08 106.04 89.92 103.74 89 100.52 85.32 94.08 84.4 86.72 87.16 79.36Z",
    fill: "banana-light",
    stroke: { color: "banana-line", width: 1.38 },
  },
  {
    d: "M84.4 77.52C85.32 87.64 89 95.92 95.44 102.36 99.12 101.44 99.58 98.22 97.74 95.92 91.76 91.32 89 84.88 89 78.44Z",
    fill: "banana",
    stroke: { color: "banana-line", width: 1.38 },
  },
  { d: "M81.64 78.44L83.48 72.92H88.08L89.46 79.36Z", fill: "banana-stem" },
  {
    d: "M99 95C99 102.18 104.82 108 112 108C119.18 108 125 102.18 125 95C125 87.82 119.18 82 112 82C104.82 82 99 87.82 99 95Z",
    fill: "tomato",
  },
  { d: "M117 83A13 13 0 0 1 112 108A20 20 0 0 0 117 83Z", fill: "tomato-shade" },
  { d: "M112 85L104 82L109 80L112 75L115 80L121 82Z", fill: "palm-leaf" },
  { d: "M52 106H148V113H52Z", fill: "wood-rim" },
  { d: "M58 113H142V134H58Z", fill: "wood-front" },
  { d: "M126 113H142V134H126Z", fill: "wood-front-seam" },
  {
    d: "M84 128C84 136.84 91.16 144 100 144C108.84 144 116 136.84 116 128C116 119.16 108.84 112 100 112C91.16 112 84 119.16 84 128Z",
    fill: "coin-side",
    stroke: { color: "coin-line", width: 2.5 },
  },
  {
    d: "M84 125C84 133.84 91.16 141 100 141C108.84 141 116 133.84 116 125C116 116.16 108.84 109 100 109C91.16 109 84 116.16 84 125Z",
    fill: "smile",
    stroke: { color: "coin-line", width: 2.5 },
  },
  {
    d: "M89 125C89 131.08 93.92 136 100 136C106.08 136 111 131.08 111 125C111 118.92 106.08 114 100 114C93.92 114 89 118.92 89 125Z",
    stroke: { color: "coin-side", width: 2 },
  },
];

// Jagoan Pasar. The ribbon, the edge, the circle and the shine are those of Jagoan Warung.
export const marketBadge: Drawing = {
  ...badge,
  paths: [...badge.paths.slice(0, 4), ...middle, ...badge.paths.slice(-1)],
};
