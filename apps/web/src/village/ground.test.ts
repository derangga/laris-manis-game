import { afterAll, expect, test } from "bun:test";
import { groundFile, loadGround } from "./ground";

const names = ["innerWidth", "innerHeight", "devicePixelRatio", "createImageBitmap"] as const;
// Put back after, as the other test files run in the same globals.
const real = names.map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
);
afterAll(() => {
  for (const [name, was] of real) {
    if (was) {
      Object.defineProperty(globalThis, name, was);
    } else {
      delete (globalThis as Record<string, unknown>)[name];
    }
  }
});

let broken = false;
Object.assign(globalThis, {
  innerWidth: 844,
  innerHeight: 390,
  devicePixelRatio: 3,
  createImageBitmap: async (picture: Blob) => {
    if (broken) {
      throw new Error("Cannot decode");
    }
    return { size: picture.size };
  },
});

test("a phone takes the small one, however it is held, and a tablet or computer the large one", () => {
  const small = groundFile("1", 844, 390, 3);
  expect(small).toContain("village-ground.webp");
  // Upright, and 2 pixels a point at most.
  expect(groundFile("1", 390, 844, 3)).toBe(small);
  expect(groundFile("1", 1280, 500, 2)).toBe(small);
  for (const [width, height, ratio] of [
    [1024, 768, 2],
    [1512, 945, 2],
    [1920, 1080, 1],
    [1280, 720, 1],
  ] as const) {
    expect(groundFile("1", width, height, ratio)).toContain("village-ground-large.webp");
  }
});

test.each([
  ["1", "village"],
  ["2", "market"],
  ["3", "bakery"],
  ["4", "minimarket"],
  ["5", "hypermarket"],
] as const)("world %s has the ground of the %s", (world, name) => {
  expect(groundFile(world, 844, 390, 3)).toContain(`/${name}-ground.webp`);
  expect(groundFile(world, 1512, 945, 2)).toContain(`/${name}-ground-large.webp`);
});

test("a picture that is missing or broken is no picture, and no error", async () => {
  const fetchFile = async () => new ArrayBuffer(8);
  expect(await loadGround("1", fetchFile)).toEqual({ size: 8 } as unknown as ImageBitmap);
  expect(await loadGround("1", () => Promise.reject(new Error("404")))).toBeUndefined();
  broken = true;
  expect(await loadGround("1", fetchFile)).toBeUndefined();
  broken = false;
});
