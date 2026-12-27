import { describe, expect, test } from "bun:test";
import type { Item } from "@laris/game/customer";
import { isBig } from "@laris/game/deals";
import { SMALLEST } from "../../shift/layout";
import { scannerAt } from "../basket/belt";
import { dealRow, itemMark, RIBBON, scannerMark } from "./belt";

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

const box = (left: number, bottom: number, width: number, height: number) => ({
  left,
  right: left + width,
  bottom,
  top: bottom + height,
});
const meet = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) =>
  a.left < b.right && b.left < a.right && a.bottom < b.top && b.bottom < a.top;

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

  // The boxes, up from the bottom of the screen: a tag of 42 at 5, and the picture from 51.
  test("the tags and the ½ marks cover no other tag, picture middle or number", () => {
    const scanner = scannerAt(wide);
    const s = scanner.width / 54;
    // The digits on the scanner's screen: two of them while its mark shows.
    const number = box(scanner.x + 15 * s, 50 + 62 * s, 24 * s, 22 * s);
    for (const items of ORDERS) {
      const { places } = dealRow(items, wide);
      // As wide as measured on the page: "48 24", a piece and a price, or "140".
      const tags = places.map(({ x, width }, i) => {
        const { deal, count } = items[i]!;
        const tagWidth = () => {
          if (deal === "half") {
            return 84;
          }
          if (count) {
            return 70;
          }
          // Only a big item has three digits.
          return isBig(items[i]!.kind) ? 68 : 56;
        };
        return box(x + (width - tagWidth()) / 2, 5, tagWidth(), 42);
      });
      tags.forEach((tag, i) => {
        expect(tag.left).toBeGreaterThanOrEqual(0);
        expect(tag.right).toBeLessThanOrEqual(scene);
        expect(meet(tag, number)).toBe(false);
        expect(tags.slice(i + 1).some((other) => meet(tag, other))).toBe(false);
      });
      if (items[0]!.deal !== "half") {
        continue;
      }
      const first = places[0]!;
      const on = itemMark(first);
      const beside = scannerMark(wide);
      const marks = [
        box(
          first.x + first.width - on.right - on.size,
          51 + first.height - on.top - on.size,
          on.size,
          on.size,
        ),
        box(beside.left, beside.bottom, beside.size, beside.size),
      ];
      marks.forEach((mark, at) => {
        expect(mark.left).toBeGreaterThanOrEqual(0);
        expect(mark.right).toBeLessThanOrEqual(scene);
        expect(meet(mark, number)).toBe(false);
        expect(tags.some((tag) => meet(mark, tag))).toBe(false);
        // The first mark is on its own picture.
        for (const { x, width, height } of places.slice(at === 0 ? 1 : 0)) {
          expect(meet(mark, box(x + width / 2, 51 + height / 2, 0, 0))).toBe(false);
        }
      });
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
