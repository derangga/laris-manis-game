import { expect, test } from "bun:test";
import { customerAt, totalOf } from "./customer";
import { start } from "./shift";
import type { ShiftOptions } from "./shift";
import { isStageId, STAGES } from "./stages";
import type { ItemKind } from "./stages";

const options: ShiftOptions = { players: "solo", timer: true, patient: false, guided: false };

// Written out again from the system design, so a wrong number in the stage table fails here.
const PRICES: Record<ItemKind, [number, number]> = {
  egg: [2, 4],
  noodles: [3, 5],
  soap: [4, 6],
  soySauce: [5, 8],
};

const ORDERS = [
  { stage: "1-1", counts: [2], maxPerKind: 1, min: 5, max: 10 },
  { stage: "1-2", counts: [3], maxPerKind: 1, min: 9, max: 19 },
  { stage: "1-3", counts: [2, 3], maxPerKind: 1, min: 5, max: 19 },
  { stage: "1-4", counts: [5], maxPerKind: 2, min: 14, max: 20 },
] as const;

for (const { stage, counts, maxPerKind, min, max } of ORDERS) {
  test(`${stage}: 10,000 seeds stay inside the tables`, () => {
    const bad: Array<unknown> = [];
    for (let seed = 0; seed < 10_000; seed++) {
      // The first customer, and a later one of the same shift.
      for (const { items } of [
        start(stage, options, seed, 0).customer,
        customerAt(stage, seed, 7),
      ]) {
        const total = totalOf(items);
        const fine =
          (counts as ReadonlyArray<number>).includes(items.length) &&
          total >= min &&
          total <= max &&
          items.every(({ kind, price }) => {
            const same = items.filter((item) => item.kind === kind);
            const [low, high] = PRICES[kind];
            return (
              price >= low &&
              price <= high &&
              same.length <= maxPerKind &&
              same.every((item) => item.price === price)
            );
          });
        if (!fine) {
          bad.push({ seed, items });
        }
      }
    }
    expect(bad).toEqual([]);
  });
}

test("the same input gives equal results, another seed does not", () => {
  expect(start("1-4", options, 42, 1000)).toEqual(start("1-4", options, 42, 1000));
  expect(customerAt("1-4", 42, 3)).toEqual(customerAt("1-4", 42, 3));
  expect(start("1-4", options, 43, 1000).customer.items).not.toEqual(
    start("1-4", options, 42, 1000).customer.items,
  );
});

test("the regulars take turns in a fixed order", () => {
  const who = [0, 1, 2, 3, 4, 5].map((index) => customerAt("1-1", 9, index).regular);
  expect(who).toEqual(["ibu", "kid", "bapak", "ibu", "kid", "bapak"]);
});

test("the shift length and the solo targets", () => {
  expect(Object.values(STAGES).map((s) => [s.length, s.patience, s.minimum, s.target])).toEqual([
    [120_000, 45_000, 2, 4],
    [120_000, 60_000, 2, 4],
    [120_000, 35_000, 3, 5],
    [120_000, 75_000, 2, 3],
  ]);
  expect(Object.values(STAGES).map((s) => s.gap)).toEqual([2000, 2000, 0, 2000]);
  expect(["1-1", "1-4", "2-1", "toString"].map(isStageId)).toEqual([true, true, false, false]);
});
