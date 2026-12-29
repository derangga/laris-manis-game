import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action } from "./apply";
import "./basket";
import "./bread";
import {
  changeDue,
  currentLine,
  customerAt,
  isReady,
  linesOf,
  notesOf,
  paidPieces,
} from "./customer";
import type { Item } from "./customer";
import { isBig } from "./deals";
import { money } from "./money";
import { present } from "./present";
import { start } from "./shift";
import type { Seat, Shift } from "./shift";
import type { ItemKind, StageId } from "./stages";

// Written out again from the system design, so a wrong number in the stage table fails here.
const NORMAL = {
  sampo: [11, 15, 1],
  deterjen: [12, 17, 1],
  minyak: [15, 20, 1],
  beras: [25, 40, 1],
} as const;
const HALF = { bola: [10, 18, 2], payung: [20, 28, 2], tas: [40, 48, 2] } as const;
const FREE = { kauskaki: [2, 5, 1], buku: [2, 6, 1], kaus: [5, 10, 1] } as const;
const BIG = { kipas: [125, 125, 5], penanak: [110, 140, 5] } as const;
const PRICE: Partial<Record<ItemKind, readonly [min: number, max: number, step: number]>> = {
  ...NORMAL,
  ...HALF,
  ...FREE,
  ...BIG,
};
const ORDERS = [
  { stage: "5-1", deals: ["half"], singles: 2, big: 0, totals: [28, 84], amounts: [50, 100] },
  { stage: "5-2", deals: ["free"], singles: 1, big: 0, totals: [21, 80], amounts: [50, 100] },
  { stage: "5-3", deals: ["half"], singles: 2, big: 0, totals: [21, 83], amounts: [50, 100] },
  {
    stage: "5-4",
    deals: ["half", "free"],
    singles: 1,
    big: 1,
    totals: [114, 199],
    amounts: [150, 200],
  },
] as const;

for (const { stage, deals, singles, big, totals, amounts } of ORDERS) {
  test(`${stage}: 10,000 seeds stay inside the tables`, () => {
    const bad: Array<unknown> = [];
    const seen = new Set<string>();
    for (let seed = 0; seed < 10_000; seed++) {
      const { items, payment, rush } = customerAt(stage, seed, seed % 16);
      // Customers 2 and 3 of 5-3 are its rush, with one normal item less.
      const wanted = stage === "5-3" && [1, 2].includes(seed % 16) ? singles - 1 : singles;
      const lines = linesOf(items);
      const [first, ...others] = items;
      const { deal, kind, price, count = 1 } = present(first, "a discounted item");
      // What is paid, worked out here and not by totalOf.
      const paid =
        deal === "half" ? price / 2 : price * ({ 3: 2, 4: 3, 5: 4, 6: 4 }[count] ?? Number.NaN);
      const total = others.reduce((sum, item) => sum + item.price, paid);
      const normals = others.filter((item) => item.kind in NORMAL).length;
      const change = present(payment, "a payment") - total;
      items.forEach((item) => seen.add(item.kind));
      seen.add(deal === "free" ? `${count} pieces` : `${deal}`);
      const fine =
        (deals as ReadonlyArray<unknown>).includes(deal) &&
        kind in (deal === "half" ? HALF : FREE) &&
        others.every((item) => item.deal === undefined && item.count === undefined) &&
        others.filter((item) => item.kind in BIG).length === big &&
        (big === 0 || (others[0] !== undefined && isBig(others[0].kind))) &&
        normals === (big === 1 && deal === "free" ? 0 : wanted) &&
        (rush === true) === wanted < singles &&
        others.length === big + normals &&
        new Set(items.map((item) => item.kind)).size === items.length &&
        items.every((item) => {
          const [min, max, step] = present(PRICE[item.kind], "a price");
          return item.price >= min && item.price <= max && item.price % step === 0;
        }) &&
        total >= totals[0] &&
        total <= totals[1] &&
        ![50, 100, 150, 200].includes(total) &&
        payment === [50, 100, 150, 200].find((amount) => amount > total) &&
        (amounts as ReadonlyArray<number>).includes(present(payment, "a payment")) &&
        change >= 1 &&
        change <= 49 &&
        lines.length >= 2 &&
        lines.length <= 3 &&
        lines.every((line) => Number.isInteger(line.answer)) &&
        lines.at(-1)?.answer === total &&
        // So a price is never taken for a number of pieces.
        (deal === "half" || present(lines[1], "a price").answer > count);
      if (!fine) {
        bad.push({ seed, items, payment });
      }
    }
    expect(bad).toEqual([]);
    for (const deal of deals) {
      for (const one of deal === "half" ? ["half"] : [3, 4, 5, 6].map((n) => `${n} pieces`)) {
        expect(seen).toContain(one);
      }
      for (const kind of Object.keys(deal === "half" ? HALF : FREE)) {
        expect(seen).toContain(kind);
      }
    }
    for (const kind of Object.keys(big ? { ...NORMAL, ...BIG } : NORMAL)) {
      expect(seen).toContain(kind);
    }
  });
}

test("3, 4, 5 and 6 pieces are paid as 2, 3, 4 and 4", () => {
  expect([3, 4, 5, 6].map(paidPieces)).toEqual([2, 3, 4, 4]);
});

test("150 is two notes, and 200 too", () => {
  expect([50, 100, 150, 200].map((payment) => notesOf(money(payment)))).toEqual(
    [[50], [100], [100, 50], [100, 100]].map((notes) => notes.map(money)),
  );
});

test("the new ones come first, and join the later stages", () => {
  const who = (stage: StageId) =>
    Array.from({ length: 24 }, (_, index) => customerAt(stage, 5, index).regular);
  const added = ["kupon", "kembar", "gamer", "kuat", "piyama"] as const;
  const newOnes = (stage: StageId) => added.filter((look) => who(stage).includes(look));
  expect(who("5-1")[0]).toBe("kupon");
  expect(who("5-4").slice(0, 2)).toEqual(["kuat", "piyama"]);
  expect(newOnes("5-1")).toEqual(["kupon"]);
  expect(newOnes("5-2")).toEqual(["kupon", "kembar"]);
  expect(newOnes("5-3")).toEqual(["kupon", "kembar", "gamer"]);
  expect(newOnes("5-4")).toEqual([...added]);
  expect(who("5-4").filter((look) => look === "kuat" || look === "piyama")).toHaveLength(2);
  for (const look of who("5-4").slice(2, 7)) {
    expect(added).not.toContain(look);
  }
  expect(who("5-4")).not.toContain("mempelai");
});

const item = (kind: ItemKind, price: number): Item => ({
  kind,
  price: money(price),
  revealed: false,
});

const half: ReadonlyArray<Item> = [
  { ...item("payung", 24), deal: "half" },
  item("sampo", 14),
  item("minyak", 18),
];
const free: ReadonlyArray<Item> = [
  { ...item("kaus", 7), count: 6, deal: "free" },
  item("deterjen", 15),
];

test("half price is a division, and then a running total", () => {
  expect(linesOf(half)).toEqual([
    { op: ":", item: 0, price: money(24), answer: money(12) },
    { op: "+", item: 1, parts: [12, 14], answer: money(26) },
    { op: "+", item: 2, parts: [26, 18], answer: money(44) },
  ]);
});

test("buy 2, get 1 free is the pieces to pay for, then pieces times price", () => {
  expect(linesOf(free)).toEqual([
    { op: "free", item: 0, count: 6, answer: money(4) },
    { op: "×", item: 0, count: 4, price: money(7), answer: money(28) },
    { op: "+", item: 1, parts: [28, 15], answer: money(43) },
  ]);
});

function send(shift: Shift, seat: Seat, action: Action): Shift {
  const result = apply(shift, seat, action, 0);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

const solo = { players: "solo", timer: false, patient: false, guided: false } as const;

test("each sum needs only the scan of its own item, up to the change for 150 and 200", () => {
  const big = [{ ...item("bola", 10), deal: "half" as const }, item("kipas", 125)];
  for (const [items, payment, scans] of [
    [half, 50, [0, 1, 2]],
    [free, 50, [0, 0, 1]],
    [[...big, item("sampo", 11)], 150, [0, 1, 2]],
    [[...big, item("beras", 40)], 200, [0, 1, 2]],
  ] as const) {
    const begun = start("5-1", solo, 1, 0);
    let shift: Shift = {
      ...begun,
      customer: { ...begun.customer, items, payment: money(payment) },
    };
    for (const scan of scans) {
      const typed = { kind: "enterTotal", amount: currentLine(shift.customer).answer } as const;
      if (!shift.customer.items[scan]?.revealed) {
        expect(isReady(shift.customer)).toBe(false);
        shift = send(shift, "items", { kind: "reveal", item: scan });
      }
      shift = send(shift, "money", typed);
    }
    shift = send(shift, "money", { kind: "takeMoney" });
    let left: number = changeDue(shift.customer);
    const pieces = [20, 10, 5, 2, 1].flatMap((piece) => {
      const times = Math.floor(left / piece);
      left -= times * piece;
      return Array.from({ length: times }, () => money(piece));
    });
    shift = send(shift, "money", { kind: "giveChange", pieces });
    expect([shift.served, shift.wrongFirstTries]).toEqual([1, 0]);
  }
});

test("the price of the pieces to pay for answers both of their sums", () => {
  const big = [present(free[0], "the shirts"), item("kipas", 125)];
  for (const [items, payment] of [
    [free, 50],
    [big, 200],
  ] as const) {
    const begun = start("5-2", solo, 1, 0);
    const scanned = items.map((one) => ({ ...one, revealed: true }));
    const shift: Shift = {
      ...begun,
      customer: { ...begun.customer, items: scanned, payment: money(payment) },
    };
    const type = (amount: number) =>
      send(shift, "money", { kind: "enterTotal", amount: money(amount) });
    // 4 of the 6 shirts at 7.
    expect([type(28).customer.line, type(28).wrongFirstTries]).toEqual([2, 0]);
    expect([type(4).customer.line, type(4).wrongFirstTries]).toEqual([1, 0]);
    // Without the discount.
    expect([type(42).customer.line, type(42).wrongFirstTries]).toEqual([0, 1]);
  }
});

function ordersOf(worlds: ReadonlyArray<number>): string {
  const hash = new Bun.CryptoHasher("sha256");
  for (const world of worlds) {
    for (const level of [1, 2, 3, 4]) {
      for (let seed = 0; seed < 100; seed++) {
        for (let index = 0; index < 10; index++) {
          const stage = `${world}-${level}` as StageId;
          hash.update(JSON.stringify(customerAt(stage, seed, index)));
        }
      }
    }
  }
  return hash.digest("hex");
}

// Taken from the code before World 5 came in: a seed must keep giving the same shift.
test("the orders of Worlds 1 to 4 are what they were", () => {
  expect(ordersOf([1, 2, 3, 4])).toBe(
    "42b3ec9c39fdbdc82897da3528c321f0935e9576ba650242567dd5ad152e3cc6",
  );
});

// Taken from the code before World 6 came in.
test("the orders of World 5 are what they were", () => {
  expect(ordersOf([5])).toBe("a631e910ea7ee66508a72755b014ef2e7d97bc21ff6ee56aef0f7a5e582f2e1e");
});
