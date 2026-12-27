import { describe, expect, test } from "bun:test";
import type { Item } from "@laris/game/customer";
import { SMALLEST } from "../../shift/layout";
import { scannerAt } from "../basket/belt";
import { dealRow, RIBBON } from "./belt";

type Good = Pick<Item, "kind" | "count" | "deal">;

const half: Good = { kind: "payung", deal: "half" };
const free = (count: number): Good => ({ kind: "kaus", count, deal: "free" });
const normal: Good = { kind: "sampo" };
const big: Good = { kind: "penanak" };
const BUNDLES = [3, 4, 5, 6];
// Every shape that deals.ts and a rush make.
const ORDERS: ReadonlyArray<ReadonlyArray<Good>> = [
  [half],
  [half, normal],
  [half, normal, normal],
  [half, { kind: "kipas" }, normal],
  [half, big],
  ...BUNDLES.flatMap((count) => [[free(count)], [free(count), normal], [free(count), big]]),
];

describe.each([
  ["a small phone", false, 408],
  ["a wide phone", true, 612],
])("on %s", (_, wide, scene) => {
  test("the items lie apart, before the scanner, and large enough to tap", () => {
    for (const items of ORDERS) {
      let end = 0;
      for (const { x, width } of dealRow(items, wide).places) {
        expect(x).toBeGreaterThanOrEqual(end);
        expect(width).toBeGreaterThanOrEqual(SMALLEST);
        end = x + width;
      }
      expect(end).toBeLessThanOrEqual(scannerAt(wide).x);
      expect(scannerAt(wide).end).toBeLessThanOrEqual(scene);
    }
  });

  test.each(BUNDLES)("%i pieces stay countable, with each ribbon on its own piece", (count) => {
    const [place] = dealRow([free(count), normal], wide).places;
    const { piece, spots, width } = place!;
    const tall = (piece * 80) / 78;
    expect(spots.filter(({ ribbon }) => ribbon !== undefined)).toHaveLength(Math.floor(count / 3));
    spots.forEach((spot, i) => {
      expect(spot.x).toBeGreaterThanOrEqual(0);
      expect(spot.x + piece).toBeLessThanOrEqual(width);
      // The upper middle of each is seen: none that is drawn later lies on it.
      const [x, y] = [spot.x + piece / 2, spot.y + tall / 4];
      for (const later of spots.slice(i + 1)) {
        expect(x > later.x && x < later.x + piece && y > later.y && y < later.y + tall).toBe(false);
      }
      if (spot.ribbon === undefined) {
        return;
      }
      const left = spot.x + (piece - RIBBON.width) / 2;
      const bottom = spot.y + tall - spot.ribbon;
      expect(RIBBON.width).toBeLessThanOrEqual(piece);
      expect(bottom - RIBBON.height).toBeGreaterThanOrEqual(spot.y);
      for (const other of spots) {
        const [cx, cy] = [other.x + piece / 2, other.y + tall / 2];
        const covers =
          cx > left && cx < left + RIBBON.width && cy > bottom - RIBBON.height && cy < bottom;
        expect(other !== spot && covers).toBe(false);
      }
    });
  });
});
