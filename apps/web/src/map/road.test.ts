import { expect, test } from "bun:test";
import { present } from "../present";
import pasar from "./pasar-road.json";
import { roadOf } from "./road";
import points from "./road.json";
import { SPOTS } from "./spots";
import { STRIDES } from "./strides";
import { walkAt } from "./walk";

// The market's map asks the address for `?look=2d`, and a test has none.
Object.assign(globalThis, { location: { search: "" } });
const { marketMap } = await import("../world/market-map");

const WARUNG = roadOf(points, SPOTS);
const { at: roadAt, dots: DOTS, stands: STANDS } = WARUNG;

test("the child stands on the road, left of each stage and clear of its number", () => {
  expect(STANDS).toHaveLength(4);
  for (const [i, [x, y]] of SPOTS.entries()) {
    const child = roadAt(present(STANDS[i], "a stand"));
    expect(Math.abs(child.x - (x - 60))).toBeLessThan(2);
    // Their feet, near the foot of the circle.
    expect(child.y).toBeGreaterThan(y - 25);
    expect(child.y).toBeLessThan(y + 80);
  }
});

test("a walk goes on without a jump, and the child is smaller up the road", () => {
  let before = roadAt(present(STANDS[0], "the first stand"));
  for (
    let far = present(STANDS[0], "the first stand");
    far < present(STANDS[3], "the last");
    far++
  ) {
    const now = roadAt(far);
    expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(1.5);
    before = now;
  }
  const near = roadAt(present(STANDS[0], "1-1"));
  const upRoad = roadAt(present(STANDS[1], "1-2"));
  expect(upRoad.y).toBeLessThan(near.y);
  expect(upRoad.scale).toBeLessThan(near.scale);
});

test("the dots go from the warung to the gate", () => {
  expect(roadAt(present(DOTS[0], "the first dot")).x).toBeLessThan(140);
  expect(roadAt(present(DOTS.at(-1), "the last dot")).x).toBeGreaterThan(735);
});

test("off either end is the end", () => {
  expect(roadAt(-10)).toMatchObject({ x: 112, y: 230 });
  expect(roadAt(9999)).toMatchObject({ x: 752, y: 150 });
});

test("World 1 stands and walks where and how it did before the other maps", () => {
  expect(STANDS).toEqual([103, 289, 495, 657]);
  expect(DOTS).toHaveLength(47);
  const walk = { src: { bimo: "", tala: "" }, columns: 10, pictures: 10 };
  expect(walkAt(WARUNG, walk, 103, 289, 1000)).toEqual({ far: 203, picture: 4, done: false });
  expect(walkAt(WARUNG, walk, 103, 289, 1860).done).toBe(true);
});

const PASAR = roadOf(pasar, marketMap.spots);

test("on the market's road the child stands left of each stage, on the road, with no jumps", () => {
  expect(PASAR.stands).toHaveLength(4);
  for (const [i, [x, y]] of marketMap.spots.entries()) {
    const child = PASAR.at(present(PASAR.stands[i], "a stand"));
    expect(Math.abs(child.x - (x - 60))).toBeLessThan(2);
    expect(child.y).toBeGreaterThan(y - 25);
    expect(child.y).toBeLessThan(y + 80);
  }
  let before = PASAR.at(0);
  for (let far = 1; far <= present(PASAR.stands[3], "the last"); far++) {
    const now = PASAR.at(far);
    expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(1.5);
    before = now;
  }
  // From the stall to the bakery.
  expect(PASAR.at(present(PASAR.dots[0], "the first dot")).x).toBeLessThan(140);
  expect(PASAR.at(present(PASAR.dots.at(-1), "the last dot")).x).toBeGreaterThan(685);
});

test("one round of the smooth walk covers its stride on the ground, so the feet do not slip", () => {
  const round = (STRIDES.pictures * 1000) / 60;
  const stride = present(STRIDES.stride, "a stride");
  const [start, end] = [present(PASAR.stands[0], "2-1"), present(PASAR.stands[1], "2-2")];
  for (const rounds of [1, 2, 3]) {
    const { far, picture } = walkAt(PASAR, STRIDES, start, end, rounds * round + 0.001);
    expect(PASAR.meters(far) - PASAR.meters(start)).toBeCloseTo(rounds * stride, 3);
    expect(picture).toBe(0);
  }
  // About 3 s from stage to stage, and more where the road runs up the picture.
  expect(walkAt(PASAR, STRIDES, start, end, 2000).done).toBe(false);
  expect(walkAt(PASAR, STRIDES, start, end, 6000).done).toBe(true);
});
