import { expect, test } from "bun:test";
import { apply } from "./apply";
import "./bread";
import { currentLine, customerAt, isCounted, linesOf, totalOf } from "./customer";
import { money } from "./money";
import { start } from "./shift";
import type { Seat, Shift } from "./shift";
import { STAGES } from "./stages";
import type { ItemKind, Stage } from "./stages";

// Written out again from the system design, so a wrong number in the stage table fails here.
const PRICE: Partial<Record<ItemKind, number>> = {
  sus: 2,
  donat: 3,
  cokelat: 4,
  tawar: 5,
  bolu: 10,
};
const ORDERS = [
  { stage: "3-1", kinds: ["sus", "tawar", "bolu"], pieces: [[2, 10]] },
  { stage: "3-2", kinds: ["donat", "cokelat"], pieces: [[2, 10]] },
  { stage: "3-3", kinds: ["sus", "donat", "cokelat"], pieces: [[10, 24]] },
  {
    stage: "3-4",
    kinds: ["sus", "donat", "cokelat", "tawar"],
    pieces: [
      [10, 10],
      [2, 6],
    ],
  },
] as const;

for (const { stage, kinds, pieces } of ORDERS) {
  test(`${stage}: 10,000 seeds stay inside the tables`, () => {
    const bad: Array<unknown> = [];
    const seen = new Set<string>();
    for (let seed = 0; seed < 10_000; seed++) {
      const { items, payment } = customerAt(stage, seed, seed % 8);
      const total = totalOf(items);
      const lines = linesOf(items);
      const note = [10, 20, 50].find((value) => value > total);
      const products = lines.filter((line) => line.op === "×");
      const fine =
        total <= 49 &&
        payment === note &&
        payment - total >= 1 &&
        payment - total <= 30 &&
        lines.length <= 3 &&
        lines.at(-1)?.answer === total &&
        products.every((line) => line.answer === line.count * line.price) &&
        products.reduce((sum, line) => sum + line.answer, 0) === total &&
        items.length === pieces.length &&
        new Set(items.map((item) => item.kind)).size === items.length &&
        items.every(({ kind, price, count = 0 }, at) => {
          const [min, max] = pieces[at] ?? [0, 0];
          seen.add(`${kind} ${count}`);
          return (
            (kinds as ReadonlyArray<ItemKind>).includes(kind) &&
            price === PRICE[kind] &&
            count >= min &&
            count <= max
          );
        });
      if (!fine) {
        bad.push({ seed, items, payment });
      }
    }
    expect(bad).toEqual([]);
    // Every kind comes, with the fewest and the most pieces that fit.
    const [min, max] = pieces[0];
    for (const kind of kinds.filter((one) => (PRICE[one] ?? 0) * min <= 49)) {
      expect(seen).toContain(`${kind} ${min}`);
      expect(seen).toContain(`${kind} ${Math.min(max, Math.floor(49 / (PRICE[kind] ?? 1)))}`);
    }
  });
}

test("13 donuts are three sums", () => {
  const items = [{ kind: "donat" as const, price: money(3), count: 13, revealed: true }];
  expect(linesOf(items)).toEqual([
    { op: "×", item: 0, count: 10, price: money(3), answer: money(30) },
    { op: "×", item: 0, count: 3, price: money(3), answer: money(9) },
    { op: "+", parts: [30, 9], answer: money(39) },
  ]);
});

test("the new customer comes first and only once, then the market's take turns", () => {
  const who = (stage: (typeof ORDERS)[number]["stage"]) =>
    Array.from({ length: 11 }, (_, index) => customerAt(stage, 5, index).regular);
  const round = ["ojek", "ibu", "koki", "kid", "tante", "bapak", "kakek", "adik"] as const;
  expect(who("3-1")).toEqual(["pos", ...round, "ojek", "ibu"]);
  expect(who("3-2")[0]).toBe("guru");
  expect(who("3-3")[0]).toBe("kribo");
  expect(who("3-4")).toEqual(["mempelai", "pengantin", ...round, "ojek"]);
  expect(Object.values<Stage>(STAGES).filter((stage) => stage.first)).toHaveLength(4);
});

function send(shift: Shift, seat: Seat, action: Parameters<typeof apply>[2]): Shift {
  const result = apply(shift, seat, action, 0);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

// A wedding order of three sums, with the given wrong tries before each right answer.
function solve(misses: ReadonlyArray<number>): Shift {
  let shift = start("3-4", { players: "solo", timer: true, patient: false, guided: false }, 1, 0);
  for (const item of shift.customer.items.keys()) {
    shift = send(shift, "items", { kind: "reveal", item });
  }
  for (const [line, tries] of misses.entries()) {
    expect(shift.customer).toMatchObject({ phase: "asking", line, misses: 0 });
    const { answer } = currentLine(shift.customer);
    for (let n = 0; n < tries; n++) {
      shift = send(shift, "money", { kind: "enterTotal", amount: money(answer + 1) });
    }
    shift = send(shift, "money", { kind: "enterTotal", amount: answer });
  }
  expect(shift.customer.phase).toBe("paying");
  expect(shift.wait.kind).toBe("stopped");
  return shift;
}

test("wrong tries in one order count once, and a shown answer keeps the customer uncounted", () => {
  expect(solve([1, 1, 1]).wrongFirstTries).toBe(1);
  expect(solve([0, 0, 1]).wrongFirstTries).toBe(1);
  expect(isCounted(solve([2, 2, 2]).customer)).toBe(true);
  for (const misses of [
    [3, 0, 0],
    [0, 3, 0],
    [0, 0, 3],
  ]) {
    expect(isCounted(solve(misses).customer)).toBe(false);
  }
});
