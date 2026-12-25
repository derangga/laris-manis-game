import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action } from "./apply";
import { pointed } from "./basket";
import { currentLine, customerAt, isCounted, isReady, linesOf, totalOf } from "./customer";
import type { Customer, Item } from "./customer";
import { money } from "./money";
import { present } from "./present";
import { start } from "./shift";
import type { Seat, Shift } from "./shift";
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

const solo = { players: "solo", timer: false, patient: false, guided: false } as const;

// One queue, so that the customer of any stage and seed can be put at the station.
const at = (customer: Customer): Shift => ({ ...start("4-1", solo, 1, 0), customer });

function send(shift: Shift, action: Action, seat: Seat = "items"): Shift {
  const result = apply(shift, seat, action, 0);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

const refused = (shift: Shift, action: Action, seat: Seat = "items") => {
  const result = apply(shift, seat, action, 0);
  return result.ok ? null : result.error;
};

const solve = (shift: Shift) =>
  send(shift, { kind: "enterTotal", amount: currentLine(shift.customer).answer }, "money");

const scanAll = (shift: Shift) =>
  shift.customer.items.reduce((next, _, i) => send(next, { kind: "reveal", item: i }), shift);

const missingOf = (shift: Shift) => present(shift.customer.missing, "a missing price");

const rightSpot = ({ items, missing }: Customer): number => {
  const { item, shelf } = present(missing, "a missing price");
  return shelf.findIndex(({ kind }) => kind === items[item]?.kind);
};

test("4-4: 10,000 orders miss one price, and every one of them can be finished", () => {
  const bad: Array<number> = [];
  let bundles = 0;
  for (let seed = 0; seed < 10_000; seed++) {
    const customer = customerAt("4-4", seed, seed % 16);
    let shift = scanAll(at(customer));
    const { item, shelf, noPrice } = missingOf(shift);
    const hidden = shift.customer.items.flatMap(({ revealed }, i) => (revealed ? [] : [i]));
    bundles += customer.items[item]?.count === undefined ? 0 : 1;
    const fine =
      noPrice &&
      hidden.join() === `${item}` &&
      shelf.length === 6 &&
      new Set(shelf.map(({ kind }) => kind)).size === 6 &&
      shelf.every(({ kind, price }) => {
        const [min, max] = present(PRICE[kind], "a price");
        const ordered = customer.items.find((other) => other.kind === kind);
        return price >= min && price <= max && (!ordered || ordered.price === price);
      }) &&
      shelf.some(({ kind }) => kind === customer.items[item]?.kind);
    shift = send(shift, { kind: "openShelf" });
    shift = send(shift, { kind: "lookUp", item: rightSpot(shift.customer) });
    while (shift.customer.phase === "asking") {
      shift = solve(shift);
    }
    if (!fine || shift.customer.phase !== "paying" || missingOf(shift).open) {
      bad.push(seed);
    }
  }
  expect(bad).toEqual([]);
  expect(bundles).toBeGreaterThanOrEqual(3000);
  expect(bundles).toBeLessThanOrEqual(7000);
});

test("only 4-4 misses a price", () => {
  expect(customerAt("4-3", 1, 0)).not.toHaveProperty("missing");
  expect(customerAt("1-1", 1, 0)).not.toHaveProperty("missing");
});

test("the shelf opens only after a scan that found no price, and ten wrong taps cost nothing", () => {
  const begun = at(customerAt("4-4", 1, 0));
  const { item } = missingOf(begun);
  const open = { kind: "openShelf" } as const;
  const close = { kind: "closeShelf" } as const;
  expect(refused(begun, open)).toBe("wrongMoment");
  expect(refused(begun, close)).toBe("wrongMoment");
  expect(refused(begun, { kind: "lookUp", item: 0 })).toBe("wrongMoment");
  // A second scan is harmless.
  const scanned = send(send(begun, { kind: "reveal", item }), { kind: "reveal", item });
  expect(scanned.customer.items[item]?.revealed).toBe(false);
  expect(refused(scanned, open, "money")).toBe("wrongSeat");
  let shift = send(scanned, open);
  expect(refused(shift, open)).toBe("wrongMoment");
  expect(refused(shift, { kind: "reveal", item: 0 })).toBe("wrongMoment");
  expect(refused(shift, { kind: "enterTotal", amount: money(1) }, "money")).toBe("wrongMoment");
  expect(refused(shift, { kind: "lookUp", item: 6 })).toBe("noSuchItem");
  expect(refused(shift, { kind: "lookUp", item: -1 })).toBe("noSuchItem");

  const right = rightSpot(shift.customer);
  const wrong = { kind: "lookUp", item: (right + 1) % 6 } as const;
  for (let tap = 1; tap <= 10; tap++) {
    shift = send(shift, wrong);
    expect(pointed(shift.customer)).toBe(tap < 3 ? undefined : right);
    // Closing and opening keeps the count.
    shift = send(send(shift, close), open);
  }
  expect([missingOf(shift).wrong, shift.wrongFirstTries]).toEqual([10, 0]);
  expect([shift.customer.misses, isCounted(shift.customer)]).toEqual([0, true]);

  const found = send(shift, { kind: "lookUp", item: right });
  expect([found.customer.items[item]?.revealed, missingOf(found).open]).toEqual([true, false]);
  expect(refused(found, open)).toBe("wrongMoment");
  expect(send(found, { kind: "reveal", item }).customer).toEqual(found.customer);
});

test("a sum whose price is known can be solved before the shelf is opened", () => {
  // The single item is missing, so the multiplication does not wait for it.
  let seed = 0;
  while (customerAt("4-4", seed, 0).missing?.item !== 1) {
    seed++;
  }
  const scanned = scanAll(at(customerAt("4-4", seed, 0)));
  expect(isReady(scanned.customer)).toBe(true);
  const next = solve(scanned);
  expect([next.customer.line > 0, isReady(next.customer)]).toEqual([true, false]);
  expect(refused(next, { kind: "enterTotal", amount: money(1) }, "money")).toBe("priceHidden");
});

test("a stage with every price in the computer has no shelf", () => {
  const shift = start("1-1", solo, 1, 0);
  expect(refused(shift, { kind: "openShelf" })).toBe("wrongMoment");
  expect(refused(shift, { kind: "lookUp", item: 0 })).toBe("wrongMoment");
});
