// The smooth walk of both children, with the walk of the story: feet that do not slip. Made by
// design/3d/warung-look-3/scripts/marketmap.py. A map that names it downloads it.
import bimo from "./bimo-stride-walk.webp";
import type { Strip } from "./road";
import tala from "./tala-stride-walk.webp";

export const STRIDES: Strip = {
  src: { bimo, tala },
  columns: 10,
  pictures: 40,
  // story.py's step of 0.72 m, at the size the children have on a map.
  stride: 0.72 * 0.95,
};
