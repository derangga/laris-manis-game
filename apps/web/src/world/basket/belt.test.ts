import { money } from "@laris/game/money";
import { expect, test } from "bun:test";
import { beltRow, scannerAt, searching } from "./belt";

test("a bundle of any size and two single items fit before the scanner", () => {
  for (const wide of [true, false]) {
    for (const count of [2, 3, 4, 5]) {
      for (const items of [
        [{ count }, {}, {}],
        [{ count }, {}],
      ]) {
        const last = beltRow(items, wide).places.at(-1);
        expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual(scannerAt(wide).x);
      }
    }
  }
});

test("each picture slides to the middle of the scanner", () => {
  const { places } = beltRow([{ count: 5 }, {}, {}], false);
  for (const { x, width, slide } of places) {
    expect(x + width / 2 + slide).toBe(258);
  }
  // Five pieces make two rows, three behind and two in front.
  expect(new Set(places[0]?.spots.map(({ y }) => y)).size).toBe(2);
});

test("an item is looked for from the scan that found no price until it is revealed", () => {
  const item = { kind: "beras", price: money(35), revealed: false } as const;
  const missing = { item: 0, shelf: [], noPrice: true, open: false, wrong: 0 };
  expect(searching({ items: [item], missing: { ...missing, noPrice: false } })).toBeUndefined();
  expect(searching({ items: [item], missing })).toBe(0);
  expect(searching({ items: [{ ...item, revealed: true }], missing })).toBeUndefined();
});
