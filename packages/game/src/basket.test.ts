import { expect, test } from "bun:test";
import { apply } from "./apply";
import "./basket";
import { customerAt, isReady, linesOf, totalOf } from "./customer";
import type { Item } from "./customer";
import { money } from "./money";
import { present } from "./present";
import { start } from "./shift";
import type { Shift } from "./shift";
import type { ItemKind } from "./stages";

// Written out again from the system design, so a wrong number in the stage table fails here.
const PRICE: Partial<Record<ItemKind, readonly [number, number]>> = {
  apel: [2, 4],
  susu: [4, 7],
  biskuit: [5, 9],
  tisu: [8, 10],
  sampo: [11, 15],
  deterjen: [12, 17],
  minyak: [15, 20],
  beras: [25, 40],
};
const BUNDLED = new Set<ItemKind>(["apel", "susu", "biskuit", "tisu"]);
const ORDERS = [
  { stage: "4-1", bundle: [2, 2], singles: 2, totals: [11, 49], notes: [20, 50], first: 1 },
  { stage: "4-2", bundle: [2, 5], singles: 2, totals: [51, 99], notes: [100], first: 1 },
  { stage: "4-3", bundle: [2, 5], singles: 1, totals: [21, 99], notes: [50, 100], first: 1 },
  { stage: "4-4", bundle: [2, 5], singles: 1, totals: [51, 99], notes: [100], first: 2 },
] as const;

for (const { stage, bundle, singles, totals, notes, first } of ORDERS) {
  test(`${stage}: 10,000 seeds stay inside the tables`, () => {
    const bad: Array<unknown> = [];
    const seen = new Set<string>();
    for (let seed = 0; seed < 10_000; seed++) {
      const { items, payment, regular } = customerAt(stage, seed, seed % 16);
      const total = totalOf(items);
      const lines = linesOf(items);
      const [group, ...others] = items;
      const count = group?.count ?? 0;
      seen.add(regular);
      seen.add(`bundle of ${count}`);
      for (const { kind } of items) {
        seen.add(kind);
      }
      const fine =
        total >= totals[0] &&
        total <= totals[1] &&
        total !== 20 &&
        total !== 50 &&
        payment === [20, 50, 100].find((note) => note > total) &&
        (notes as ReadonlyArray<number>).includes(payment) &&
        payment - total >= 1 &&
        payment - total <= 49 &&
        count >= bundle[0] &&
        count <= bundle[1] &&
        BUNDLED.has(present(group, "a bundle").kind) &&
        others.length === singles &&
        others.every((item) => item.count === undefined) &&
        new Set(items.map((item) => item.kind)).size === items.length &&
        items.every(({ kind, price }) => {
          const [min, max] = present(PRICE[kind], "a price");
          return price >= min && price <= max;
        }) &&
        lines.length === items.length &&
        lines.at(-1)?.answer === total;
      if (!fine) {
        bad.push({ seed, items, payment });
      }
    }
    expect(bad).toEqual([]);
    for (const kind of Object.keys(PRICE)) {
      expect(seen).toContain(kind);
    }
    for (let count = bundle[0]; count <= bundle[1]; count++) {
      expect(seen).toContain(`bundle of ${count}`);
    }
    // The new ones first, then the eleven older customers.
    expect([...seen].filter((one) => !(one in PRICE) && !one.startsWith("bundle"))).toHaveLength(
      first + 11,
    );
    expect(seen).not.toContain("mempelai");
    expect(seen).not.toContain("pengantin");
  });
}

const item = (kind: ItemKind, price: number): Item => ({
  kind,
  price: money(price),
  revealed: false,
});

const order = [{ ...item("biskuit", 8), count: 3 }, item("minyak", 18), item("deterjen", 14)];

test("a mixed order is a running total", () => {
  expect(linesOf(order)).toEqual([
    { op: "×", item: 0, count: 3, price: money(8), answer: money(24) },
    { op: "+", item: 1, parts: [24, 18], answer: money(42) },
    { op: "+", item: 2, parts: [42, 14], answer: money(56) },
  ]);
});

test("each sum needs only the scan of its own item, and typing before it counts no miss", () => {
  const begun = start(
    "4-1",
    { players: "solo", timer: false, patient: false, guided: false },
    1,
    0,
  );
  let shift: Shift = { ...begun, customer: { ...begun.customer, items: order } };
  for (const [at, amount] of [24, 42, 56].entries()) {
    const typed = { kind: "enterTotal", amount: money(amount) } as const;
    expect(isReady(shift.customer)).toBe(false);
    expect(apply(shift, "money", typed, 0)).toEqual({ ok: false, error: "priceHidden" });
    const scan = apply(shift, "items", { kind: "reveal", item: at }, 0);
    const solved = apply(
      present(scan.ok ? scan.value : undefined, "a scan").shift,
      "money",
      typed,
      0,
    );
    shift = present(solved.ok ? solved.value : undefined, "an answer").shift;
    expect(shift.customer.misses).toBe(0);
  }
  expect(shift.customer.phase).toBe("paying");
  expect(shift.wrongFirstTries).toBe(0);
});
