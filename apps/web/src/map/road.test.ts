import { expect, test } from "bun:test";
import { present } from "../present";
import { DOTS, roadAt, STANDS } from "./road";
import { SPOTS } from "./spots";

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
