import { expect, test } from "bun:test";
import { apply } from "../3d/math";
import type { Look3Model } from "./model";
import { sunView } from "./renderer";
import { createList, createLook3Gpu, toClip, toShadow } from "./webgpu";

const box = { min: [-3, 0, -2], max: [4, 2, 1] } as const;
const sun = [0, 0.8, 0.6] as const;

test("depth goes from 0 to 1, and a shadow is looked up from its top", () => {
  const view = sunView(sun, box);
  for (const point of [
    [-3, 0, -2, 1],
    [4, 2, 1, 1],
    [1, 1, 0, 1],
  ] as const) {
    const [x, y, z] = apply(view, point);
    const clip = apply(toClip(view), point);
    const place = apply(toShadow(view), point);
    expect(clip[0]).toBeCloseTo(x, 6);
    expect(clip[1]).toBeCloseTo(y, 6);
    expect(clip[2]).toBeCloseTo((z + 1) / 2, 6);
    expect(place[0]).toBeCloseTo((x + 1) / 2, 6);
    expect(place[1]).toBeCloseTo((1 - y) / 2, 6);
    expect(place[2]).toBeCloseTo(clip[2], 6);
  }
});

test("the list says where each thing starts, also after it grew", () => {
  const list = createList();
  expect(list.add([1, 2, 3, 4])).toBe(0);
  expect(list.add(new Float32Array(8000).fill(7))).toBe(1);
  expect(list.add([5, 6, 7, 8])).toBe(2001);
  expect(Array.from(list.filled().subarray(0, 5))).toEqual([1, 2, 3, 4, 7]);
  expect(Array.from(list.filled().subarray(-4))).toEqual([5, 6, 7, 8]);
  list.clear();
  expect(list.filled()).toHaveLength(0);
});

test("without WebGPU the canvas stays free for WebGL2", async () => {
  let asked = 0;
  const canvas = { getContext: () => asked++ } as unknown as HTMLCanvasElement;
  const site = { still: box, moving: box, lamp: [0, 0, 0], shop: [0, 0, 0] } as const;
  const events = { onLost: () => {}, onError: () => {} };
  const made = await createLook3Gpu(canvas, {} as Look3Model, [], site, events);
  expect(made).toBeUndefined();
  expect(asked).toBe(0);
});
