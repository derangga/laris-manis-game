import { expect, mock, test } from "bun:test";
import { present } from "../present";
import bakery from "./bakery-road.json";
import branch from "./branch-road.json";
import hypermarket from "./hypermarket-road.json";
import minimarket from "./minimarket-road.json";
import pasar from "./pasar-road.json";
import { roadOf } from "./road";
import points from "./road.json";
import { SPOTS } from "./spots";
import { STRIDES } from "./strides";
import { gaitFor, walkAt } from "./walk";

// The market's map asks the address for `?look=2d`, and a test has none.
Object.assign(globalThis, { location: { search: "" } });
// The sign of the last map is a component, and a test has no page to draw it on.
void mock.module("../world/branch/City", () => ({ City: () => null }));
const { marketMap } = await import("../world/market-map");
const { bakeryMap } = await import("../world/bakery-map");
const { minimarketMap } = await import("../world/minimarket-map");
const { hypermarketMap } = await import("../world/hypermarket-map");
const { branchMap } = await import("../world/branch-map");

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
const BRANCH = roadOf(branch, branchMap.spots, branchMap.firstLeft);

test.each([
  ["market", PASAR, marketMap, 685],
  ["bakery", BAKERY, bakeryMap, 690],
  ["minimarket", MINIMARKET, minimarketMap, 690],
  ["hypermarket", HYPERMARKET, hypermarketMap, 660],
  ["branch", BRANCH, branchMap, 660],
])(
  "on the %s's road the child stands left of each stage, on the road, with no jumps",
  (_, road, map, gate) => {
    expect(road.stands).toHaveLength(4);
    for (const [i, [x, y]] of map.spots.entries()) {
      const child = road.at(present(road.stands[i], "a stand"));
      expect(Math.abs(child.x - (x - ((!i && map.firstLeft) || 60)))).toBeLessThan(2);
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

const ROADS = [WARUNG, PASAR, BAKERY, MINIMARKET, HYPERMARKET, BRANCH];

test.each(["step", "run"] as const)(
  "one round of the %s covers its stride on the ground, so the feet do not slip",
  (gait) => {
    const { pictures, stride } = STRIDES[gait];
    for (const road of ROADS) {
      // A way that asks for this gait, with more than two rounds in it.
      const start = present(road.stands[0], "stage 1");
      const end = gait === "step" ? road.units(road.meters(start) + 2.9) : road.end;
      const { speed } = gaitFor(road.meters(end) - road.meters(start));
      for (const rounds of [1, 2]) {
        for (const shown of [rounds * pictures, rounds * pictures + 3]) {
          // The picture is the nearest one, a little before and a little after it.
          for (const off of [-0.4, 0.4]) {
            const gone = (shown + off) * (stride / pictures);
            const now = walkAt(road, STRIDES, start, end, (gone * 1000) / speed);
            expect(now.gait).toBe(gait);
            expect(road.meters(now.far) - road.meters(start)).toBeCloseTo(gone, 3);
            expect(now.picture).toBe(shown % pictures);
          }
        }
      }
    }
  },
);

test("back along the road the child moves toward its start", () => {
  const [from, to] = [present(WARUNG.stands[3], "1-4"), present(WARUNG.stands[0], "1-1")];
  const { far, done } = walkAt(WARUNG, STRIDES, from, to, 900);
  expect(done).toBe(false);
  expect(far).toBeLessThan(from);
  expect(far).toBeGreaterThan(to);
});

test("from anywhere to anywhere: never faster than 3.6 m/s, and the picture is where the child is", () => {
  for (const road of ROADS) {
    const places = [0, ...road.stands, road.end];
    for (const from of places) {
      for (const to of places) {
        const way = Math.abs(road.meters(to) - road.meters(from));
        let [ms, gone, fastest, off] = [0, 0, 0, 0];
        for (; !walkAt(road, STRIDES, from, to, ms).done; ms += 16) {
          const { far, gait, picture } = walkAt(road, STRIDES, from, to, ms);
          const next = Math.abs(road.meters(far) - road.meters(from));
          fastest = Math.max(fastest, (next - gone) / 0.016);
          gone = next;
          const { stride, pictures } = STRIDES[gait];
          // How far the picture is from the distance gone, in pictures of one round.
          const apart = Math.abs((gone / (stride / pictures) - picture) % pictures);
          off = Math.max(off, Math.min(apart, pictures - apart));
        }
        expect(fastest).toBeLessThanOrEqual(3.6 + 1e-6);
        expect(off).toBeLessThanOrEqual(0.5 + 1e-6);
        // In 1.9 s, unless the top speed asks for more.
        expect(ms).toBeLessThanOrEqual(Math.max(1900, (way / 3.6) * 1000) + 16);
      }
    }
  }
});
