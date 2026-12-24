import type { Range } from "./stages";

// splitmix32's finisher: neighbouring numbers come out unrelated.
function mix(value: number): number {
  let x = value;
  x = Math.imul(x ^ (x >>> 16), 0x21_f0_aa_ad);
  x = Math.imul(x ^ (x >>> 15), 0x73_5a_2d_97);
  return (x ^ (x >>> 15)) >>> 0;
}

// Whole numbers from a range, the same ones for the same seed and index.
export function createRandom(seed: number, index: number): (range: Range) => number {
  let state = mix(mix(seed) ^ index);
  return ([min, max]) => {
    state = (state + 0x9e_37_79_b9) | 0;
    return min + Math.floor((mix(state) / 2 ** 32) * (max - min + 1));
  };
}
