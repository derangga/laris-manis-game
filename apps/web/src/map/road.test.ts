import { expect, mock, test } from "bun:test";
import { present } from "../present";
import bakery from "./bakery-road.json";
import hypermarket from "./hypermarket-road.json";
import minimarket from "./minimarket-road.json";
import pasar from "./pasar-road.json";
import { roadOf } from "./road";
import points from "./road.json";
import { SPOTS } from "./spots";
import { STRIDES } from "./strides";
import { walkAt } from "./walk";

// The market's map asks the address for `?look=2d`, and a test has none.
Object.assign(globalThis, { location: { search: "" } });
// The sign of the last map is a component, and a test has no page to draw it on.
void mock.module("./SoonGate", () => ({ SoonGate: () => null }));
const { marketMap } = await import("../world/market-map");
const { bakeryMap } = await import("../world/bakery-map");
const { minimarketMap } = await import("../world/minimarket-map");
const { hypermarketMap } = await import("../world/hypermarket-map");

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

test("World 1 has its stands and dots where they were before the other maps", () => {
  expect(STANDS).toEqual([103, 289, 495, 657]);
  expect(DOTS).toHaveLength(47);
});

const PASAR = roadOf(pasar, marketMap.spots);

const BAKERY = roadOf(bakery, bakeryMap.spots);
const MINIMARKET = roadOf(minimarket, minimarketMap.spots);
const HYPERMARKET = roadOf(hypermarket, hypermarketMap.spots);

test.each([
  ["market", PASAR, marketMap, 685],
  ["bakery", BAKERY, bakeryMap, 690],
  ["minimarket", MINIMARKET, minimarketMap, 690],
  ["hypermarket", HYPERMARKET, hypermarketMap, 660],
])(
  "on the %s's road the child stands left of each stage, on the road, with no jumps",
  (_, road, map, gate) => {
    expect(road.stands).toHaveLength(4);
    for (const [i, [x, y]] of map.spots.entries()) {
      const child = road.at(present(road.stands[i], "a stand"));
      expect(Math.abs(child.x - (x - 60))).toBeLessThan(2);
      expect(child.y).toBeGreaterThan(y - 25);
      expect(child.y).toBeLessThan(y + 80);
    }
    let before = road.at(0);
    for (let far = 1; far <= present(road.stands[3], "the last"); far++) {
      const now = road.at(far);
      expect(Math.hypot(now.x - before.x, now.y - before.y)).toBeLessThan(1.5);
      before = now;
    }
    // From the shop to the next one.
    expect(road.at(present(road.dots[0], "the first dot")).x).toBeLessThan(140);
    expect(road.at(present(road.dots.at(-1), "the last dot")).x).toBeGreaterThan(gate);
  },
);

const ROADS = [WARUNG, PASAR, BAKERY, MINIMARKET, HYPERMARKET];

test.each(["step", "run"] as const)(
  "one round of the %s covers its stride on the ground, so the feet do not slip",
  (gait) => {
    const { pictures, stride } = STRIDES[gait];
    for (const road of ROADS) {
      const [start, end] = [present(road.stands[0], "stage 1"), road.end];
      // A time that asks for this gait.
      const meters = road.meters(end) - road.meters(start);
      const time = (meters / (gait === "step" ? 1.4 : 5)) * 1000;
      const speed = gait === "step" ? 1.4 : 5;
      for (const rounds of [1, 2]) {
        for (const shown of [rounds * pictures, rounds * pictures + 3]) {
          const ms = ((shown + 0.5) * (stride / pictures) * 1000) / speed;
          const now = walkAt(road, STRIDES, start, end, ms, time);
          expect(now.gait).toBe(gait);
          expect(road.meters(now.far) - road.meters(start)).toBeCloseTo(
            (shown * stride) / pictures,
            3,
          );
          expect(now.picture).toBe(shown % pictures);
        }
      }
    }
  },
);

test("back along the road the child moves toward its start", () => {
  const [from, to] = [present(WARUNG.stands[3], "1-4"), present(WARUNG.stands[0], "1-1")];
  const { far, done } = walkAt(WARUNG, STRIDES, from, to, 900, 1900);
  expect(done).toBe(false);
  expect(far).toBeLessThan(from);
  expect(far).toBeGreaterThan(to);
});

test("from anywhere to anywhere on a road takes 2 seconds at most", () => {
  for (const road of ROADS) {
    const places = [0, ...road.stands, road.end];
    for (const from of places) {
      for (const to of places) {
        expect(walkAt(road, STRIDES, from, to, 1900, 1900).done).toBe(true);
      }
    }
  }
});
