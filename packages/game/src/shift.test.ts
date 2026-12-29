import { expect, test } from "bun:test";
import { customerAt, totalOf } from "./customer";
import { start } from "./shift";
import type { ShiftOptions } from "./shift";
import { isStageId, STAGES } from "./stages";
import type { ItemKind, Stage } from "./stages";

const options: ShiftOptions = { players: "solo", timer: true, patient: false, guided: false };

// Written out again from the system design, so a wrong number in the stage table fails here.
const PRICES: Record<ItemKind, [number, number]> = {
  banana: [6, 9],
  fish: [7, 9],
  coconut: [5, 8],
  corn: [3, 6],
  carrot: [2, 5],
  tomato: [2, 5],
  chili: [1, 3],
  egg: [2, 4],
  noodles: [3, 5],
  soap: [4, 6],
  soySauce: [5, 8],
  sus: [2, 2],
  donat: [3, 3],
  cokelat: [4, 4],
  tawar: [5, 5],
  bolu: [10, 10],
  apel: [2, 4],
  susu: [4, 7],
  biskuit: [5, 9],
  tisu: [8, 10],
  sampo: [11, 15],
  deterjen: [12, 17],
  minyak: [15, 20],
  beras: [25, 40],
  kauskaki: [2, 5],
  buku: [2, 6],
  kaus: [5, 10],
  bola: [10, 18],
  payung: [20, 28],
  tas: [40, 48],
  kipas: [125, 125],
  penanak: [110, 140],
  jaket: [80, 120],
  syal: [40, 60],
  bakpia: [4, 9],
  kunci: [3, 6],
  batik: [60, 100],
  gelang: [2, 10],
  kain: [45, 75],
  bajaj: [35, 65],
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
    [120_000, 45_000, 2, 4],
    [120_000, 45_000, 2, 4],
    [120_000, 25_000, 3, 5],
    [120_000, 25_000, 3, 6],
    [120_000, 45_000, 2, 4],
    [120_000, 45_000, 2, 4],
    [180_000, 75_000, 2, 3],
    [180_000, 75_000, 2, 3],
    [180_000, 60_000, 2, 3],
    [180_000, 75_000, 2, 3],
    [180_000, 75_000, 2, 3],
    [180_000, 75_000, 2, 3],
    [180_000, 75_000, 2, 3],
    [180_000, 75_000, 2, 3],
    [180_000, 75_000, 2, 4],
    [240_000, 90_000, 2, 3],
    [240_000, 90_000, 2, 3],
    [240_000, 105_000, 2, 3],
    [240_000, 105_000, 2, 3],
    [300_000, 120_000, 2, 3],
  ]);
  expect(Object.values(STAGES).map((s) => s.gap)).toEqual([
    2000, 2000, 0, 2000, 2000, 2000, 2000, 0, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000,
    2000, 2000, 2000, 2000, 2000, 2000, 2000,
  ]);
  expect(["1-1", "5-4", "7-1", "toString"].map(isStageId)).toEqual([true, true, false, false]);
});

const MARKET_ORDERS = [
  { stage: "2-1", notes: [10] },
  { stage: "2-2", notes: [20] },
  { stage: "2-3", notes: [10, 20] },
  { stage: "2-4", notes: [10, 20] },
] as const;

const TOTALS = { 10: [3, 9], 20: [5, 19] } as const;

for (const { stage, notes } of MARKET_ORDERS) {
  test(`${stage}: 10,000 seeds stay inside the tables`, () => {
    const bad: Array<unknown> = [];
    const paidWith = new Set<number>();
    for (let seed = 0; seed < 10_000; seed++) {
      for (const { items, payment } of [
        start(stage, options, seed, 0).customer,
        customerAt(stage, seed, 7),
      ]) {
        const note = (notes as ReadonlyArray<10 | 20>).find((value) => value === payment);
        const total = totalOf(items);
        const fine =
          note !== undefined &&
          total >= TOTALS[note][0] &&
          total <= TOTALS[note][1] &&
          total < note &&
          note - total >= 1 &&
          note - total <= 15 &&
          items.length === 2 &&
          items[0]?.kind !== items[1]?.kind &&
          items.every(({ kind, price }) => price >= PRICES[kind][0] && price <= PRICES[kind][1]);
        if (!fine) {
          bad.push({ seed, items, payment });
        }
        paidWith.add(note ?? 0);
      }
    }
    expect(bad).toEqual([]);
    expect([...paidWith].toSorted((a, b) => a - b)).toEqual([...notes]);
  });
}

test("in the market, the regulars and the five new customers take turns", () => {
  const who = Array.from({ length: 16 }, (_, index) => customerAt("2-4", 9, index).regular);
  const round = ["ojek", "ibu", "koki", "kid", "tante", "bapak", "kakek", "adik"] as const;
  expect(who).toEqual([...round, ...round]);
});

// Taken from the code before World 2 came in: a seed must keep giving the same shift.
const WARUNG_ORDERS = [
  [
    "1-1",
    0,
    "ibu soap 5, noodles 5; kid soySauce 5, soap 4; bapak egg 2, noodles 5; kid soap 4, soySauce 5",
  ],
  [
    "1-1",
    42,
    "ibu egg 3, noodles 5; kid soap 5, soySauce 5; bapak soap 5, egg 2; kid egg 4, noodles 5",
  ],
  [
    "1-1",
    123_456_789,
    "ibu egg 3, soap 6; kid soap 6, noodles 3; bapak noodles 3, egg 4; kid noodles 3, soap 5",
  ],
  [
    "1-2",
    0,
    "ibu soySauce 6, noodles 5, soap 6; kid soySauce 7, soap 5, noodles 4; bapak soap 4, soySauce 8, noodles 3; kid soap 4, soySauce 5, egg 4",
  ],
  [
    "1-2",
    42,
    "ibu soySauce 7, noodles 5, soap 5; kid noodles 5, soySauce 8, egg 4; bapak soap 5, egg 2, noodles 3; kid egg 4, noodles 5, soySauce 7",
  ],
  [
    "1-2",
    123_456_789,
    "ibu egg 3, soap 6, noodles 3; kid soap 6, noodles 3, egg 2; bapak noodles 5, soySauce 6, egg 2; kid noodles 5, soySauce 7, soap 5",
  ],
  [
    "1-3",
    0,
    "ibu soySauce 6, noodles 5, soap 6; kid soySauce 7, soap 5; bapak soap 4, soySauce 8; kid soap 4, soySauce 5",
  ],
  [
    "1-3",
    42,
    "ibu soySauce 7, noodles 5; kid noodles 5, soySauce 8, egg 4; bapak soap 5, egg 2, noodles 3; kid egg 4, noodles 5",
  ],
  [
    "1-3",
    123_456_789,
    "ibu egg 3, soap 6; kid soap 6, noodles 3; bapak noodles 5, soySauce 6, egg 2; kid noodles 5, soySauce 7, soap 5",
  ],
  [
    "1-4",
    0,
    "ibu soap 4, soySauce 5, egg 2, noodles 5, egg 2; kid soap 4, noodles 3, noodles 3, soySauce 6, soap 4; bapak egg 3, noodles 3, noodles 3, soap 5, soap 5; kid egg 3, soap 5, soap 5, noodles 3, egg 3",
  ],
  [
    "1-4",
    42,
    "ibu soySauce 5, soap 4, soySauce 5, egg 3, egg 3; kid noodles 3, noodles 3, egg 4, soap 4, soap 4; bapak soap 5, noodles 3, egg 2, soap 5, egg 2; kid egg 2, soySauce 5, egg 2, soySauce 5, soap 4",
  ],
  [
    "1-4",
    123_456_789,
    "ibu egg 3, noodles 3, egg 3, noodles 3, soap 6; kid soap 6, soap 6, egg 2, noodles 3, egg 2; bapak egg 2, noodles 3, soySauce 8, soap 4, egg 2; kid soap 5, egg 2, noodles 4, egg 2, soap 5",
  ],
] as const;

test("World 1 orders are what they were", () => {
  for (const [stage, seed, orders] of WARUNG_ORDERS) {
    const now = [0, 1, 2, 7]
      .map((index) => {
        const { regular, items, payment } = customerAt(stage, seed, index);
        expect(payment).toBeNull();
        return `${regular} ${items.map((item) => `${item.kind} ${item.price}`).join(", ")}`;
      })
      .join("; ");
    expect(now).toBe(orders);
  }
});

test("the stages that teach something new are 1-1, 2-1, 3-1, 3-3, 4-1, 4-3, 4-4, 5-1, 5-2, 6-1, 6-2 and 6-3", () => {
  const guided = Object.entries<Stage>(STAGES).filter(([, stage]) => stage.guided);
  const ids = ["1-1", "2-1", "3-1", "3-3", "4-1", "4-3", "4-4", "5-1", "5-2", "6-1", "6-2", "6-3"];
  expect(guided.map(([id]) => id)).toEqual(ids);
});
