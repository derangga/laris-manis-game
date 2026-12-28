// The smooth walk and run of both children: feet that do not slip. Made by
// design/3d/warung-look-3/scripts/marketmap.py.
import bimoRun from "./bimo-run-walk.webp";
import bimoStep from "./bimo-step-walk.webp";
import type { Strips } from "./road";
import talaRun from "./tala-run-walk.webp";
import talaStep from "./tala-step-walk.webp";

// The strides are those of the script, at the size the children have on a map.
export const STRIDES: Strips = {
  step: { src: { bimo: bimoStep, tala: talaStep }, columns: 20, pictures: 40, stride: 1.04 * 0.95 },
  run: { src: { bimo: bimoRun, tala: talaRun }, columns: 16, pictures: 32, stride: 2.1 * 0.95 },
};
