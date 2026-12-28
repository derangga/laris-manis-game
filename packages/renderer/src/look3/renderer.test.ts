import { expect, test } from "bun:test";
import { apply } from "../3d/math";
import type { Look3Model } from "./model";
import { createLook3, sunView } from "./renderer";

const SUN = [-0.48, 0.72, 0.5] as const;
const length = Math.hypot(...SUN);
const sun = [SUN[0] / length, SUN[1] / length, SUN[2] / length] as const;
const box = { min: [-3, 0, -2], max: [4, 2, 1] } as const;
const view = sunView(sun, box);

test("a shadow picture holds its whole box", () => {
  for (const x of [box.min[0], box.max[0]]) {
    for (const y of [box.min[1], box.max[1]]) {
      for (const z of [box.min[2], box.max[2]]) {
        for (const value of apply(view, [x, y, z, 1]).slice(0, 3)) {
          expect(Math.abs(value)).toBeLessThanOrEqual(1.0001);
        }
      }
    }
  }
});

test("what is nearer to the sun falls on the same place, and in front", () => {
  const [x, y, z] = apply(view, [1, 0, 0, 1]);
  const above = apply(view, [1 + sun[0] * 2, sun[1] * 2, sun[2] * 2, 1]);
  expect(above[0]).toBeCloseTo(x, 6);
  expect(above[1]).toBeCloseTo(y, 6);
  expect(above[2]).toBeLessThan(z);
});

// A canvas whose graphics only write down which ground they were given.
function graphics() {
  const events = new EventTarget();
  const uploaded: Array<number> = [];
  const deleted: Array<WebGLTexture> = [];
  let most = 4096;
  const gl = new Proxy(
    {
      createTexture: () => ({}),
      deleteTexture: (texture: WebGLTexture) => deleted.push(texture),
      // The ground is the one picture here that is not 512 wide.
      texSubImage3D: (...all: Array<unknown>) => {
        const { width } = all.at(-1) as { width: number };
        if (width !== 512) {
          uploaded.push(width);
        }
      },
      getParameter: () => most,
      getProgramParameter: () => true,
      getExtension: () => null,
    },
    // Every other call gives an object, and every constant is a function that nobody calls.
    { get: (some, name) => (name in some ? some[name as keyof typeof some] : () => ({})) },
  );
  const canvas = Object.assign(events, { getContext: () => gl });
  const part = { first: 0, count: 0, min: [0, 0, 0], max: [0, 0, 0], line: 0 } as const;
  const model = {
    vertices: new ArrayBuffer(0),
    indices: new Uint32Array(),
    parts: new Map(["World", "Casters", "Ground", "Oyen"].map((name) => [name, part])),
    looks: [],
    places: new Map(),
    faces: 0,
    sun: [0, 1, 0.5],
  } as unknown as Look3Model;
  const site = { still: box, moving: box, lamp: [0, 0, 0], shop: [0, 0, 0] } as const;
  const picture = (width: number) => ({ width, height: width }) as ImageBitmap;
  const renderer = createLook3(
    ...([canvas as unknown as HTMLCanvasElement, model] as const),
    ...([[picture(1536), picture(512)], site] as const),
  )!;
  const restore = () => {
    events.dispatchEvent(new Event("webglcontextlost"));
    events.dispatchEvent(new Event("webglcontextrestored"));
  };
  const hold = (size: number) => {
    most = size;
  };
  return { renderer, uploaded, deleted, picture, events, restore, hold };
}

test("a sharp ground takes the place of the model's, also after the graphics were lost", () => {
  const { renderer, uploaded, deleted, picture, restore } = graphics();
  expect(uploaded).toEqual([1536]);
  renderer.ground(picture(4096));
  expect(uploaded).toEqual([1536, 4096]);
  expect(deleted).toHaveLength(1);
  restore();
  expect(uploaded).toEqual([1536, 4096, 4096]);
});

test("one that comes while the graphics are away is there when they are back", () => {
  const { renderer, uploaded, picture, events } = graphics();
  events.dispatchEvent(new Event("webglcontextlost"));
  renderer.ground(picture(3072));
  expect(uploaded).toEqual([1536]);
  events.dispatchEvent(new Event("webglcontextrestored"));
  expect(uploaded).toEqual([1536, 3072]);
});

test("a phone that cannot hold the sharp ground keeps the model's", () => {
  const { renderer, uploaded, deleted, picture, hold, restore } = graphics();
  hold(2048);
  renderer.ground(picture(3072));
  expect(deleted).toEqual([]);
  restore();
  expect(uploaded).toEqual([1536, 1536]);
});

test("nothing is given to graphics that are gone", () => {
  const { renderer, uploaded, picture } = graphics();
  renderer.dispose();
  renderer.ground(picture(4096));
  expect(uploaded).toEqual([1536]);
});
