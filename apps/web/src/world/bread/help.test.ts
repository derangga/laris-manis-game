import { describe, expect, test } from "bun:test";
import type { Customer, Item } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { breadChangeHelp, breadHelp, jumpsAdding, jumpsTo } from "./help";

const bread = (count: number, price: number): Item => ({
  kind: "donat",
  count,
  price: money(price),
  revealed: true,
});

const customer = (items: Array<Item>, changes: Partial<Customer>): Customer => ({
  regular: "pos",
  items,
  phase: "asking",
  line: 0,
  misses: 2,
  worstMisses: 0,
  changeMisses: 0,
  payment: money(50),
  ...changes,
});

test.each([
  [6, 3, "Lompat 3:\n3, 6, 9, ...\n6 kali, ya."],
  [3, 4, "Lompat 4:\n4, 8, ...\n3 kali, ya."],
  [2, 7, "Mulai dari 7. Tambah 7 lagi."],
  [1, 5, "Cuma ada 1. Lihat harga satunya, ya."],
  [10, 4, "Lompat 10:\n10, 20, 30, ...\n4 kali, ya."],
  [10, 2, "Mulai dari 10. Tambah 10 lagi."],
  [20, 2, "Lompat 10:\n10, 20, 30, ...\n4 kali, ya."],
  [20, 3, "Lompat 10:\n10, 20, 30, ...\n6 kali, ya."],
  [20, 4, "Lompat 10:\n10, 20, 30, ...\n8 kali, ya."],
])("counts %p × %p in jumps without the answer", (count, price, text) => {
  expect(breadHelp(customer([bread(count, price)], {}), false)).toEqual({ kind: "own", text });
});

test("draws rows and says the result from the third miss", () => {
  const six = customer([bread(6, 3)], { misses: 3 });
  const drawing = { count: 6, price: 3 };
  expect(breadHelp(six, false)).toEqual({ kind: "own", drawing, text: "Jadi 18.\nKetik 18, ya!" });
  expect(breadHelp(six, true)).toEqual({
    kind: "own",
    drawing,
    text: "6 × 3 jadi 18. Ketik 18, ya!",
  });
  expect(breadHelp({ ...six, misses: 1 }, false)).toBeUndefined();
});

describe("adding", () => {
  test.each([
    [
      [20, 19],
      [20, 30, 39],
    ],
    [
      [30, 8],
      [30, 38],
    ],
    [
      [20, 20],
      [20, 40],
    ],
    [
      [25, 10, 4],
      [25, 35, 39],
    ],
  ])("stops at the right places for %p", (parts, numbers) => {
    expect(jumpsAdding(parts)).toEqual(numbers);
  });

  // 3 boxes of 10 donuts and 3 loose ones: the third sum of the order adds 30 and 9.
  const order = [bread(13, 3)];

  test("hints, then draws the jumps", () => {
    expect(breadHelp(customer(order, { line: 2 }), false)).toEqual({
      kind: "own",
      text: "Mulai dari 30. Lalu hitung 9 lagi.",
    });
    expect(breadHelp(customer(order, { line: 2, misses: 3 }), false)).toEqual({
      kind: "own",
      drawing: { jumps: [30, 39] },
      text: "Jadi 39.\nKetik 39, ya!",
    });
  });
});

describe("change from a 50", () => {
  const due = (total: number, changeMisses: number, paid = 50) =>
    breadChangeHelp(
      customer([bread(total, 1)], { phase: "change", changeMisses, payment: money(paid) }),
    );

  test("goes to the next ten first", () => {
    expect(jumpsTo(36, 50)).toEqual([36, 40, 50]);
    expect(due(36, 2)).toEqual({
      kind: "hint",
      text: "Mulai dari 36. Hitung ke 40, lalu ke 50.",
    });
    expect(due(36, 3)).toEqual({
      kind: "own",
      drawing: { jumps: [36, 40, 50], give: [money(10), money(2), money(2)] },
      text: "Beri:",
    });
  });

  test("jumps once from a round ten, or in the last ten", () => {
    expect(jumpsTo(20, 50)).toEqual([20, 50]);
    expect(jumpsTo(43, 50)).toEqual([43, 50]);
    expect(due(40, 2)).toEqual({ kind: "hint", text: "Mulai dari 40. Hitung sampai 50." });
  });

  test("keeps the blocks of World 2 for a 20", () => {
    expect(due(12, 3, 20)).toEqual({ kind: "count", total: 12, paid: 20 });
    expect(due(12, 1, 20)).toBeUndefined();
  });
});

// Every sum of 4-1 to 4-4 that adds one price to the last answer.
const sums = Array.from({ length: 95 }, (_, i) => i + 4).flatMap((last) =>
  Array.from({ length: Math.min(95, 99 - last) }, (_, i) => [last, i + 1] as const),
);

test("every addition to the last answer is counted truly and completely", () => {
  for (const [last, price] of sums) {
    const total = last + price;
    const two = customer(
      [last, price].map((each) => ({ kind: "egg", price: money(each), revealed: true })),
      {},
    );
    const rest = price % 10;
    const split = price > 10 && rest > 0;
    const numbers = split ? [last, total - rest, total] : [last, total];
    let text = `Mulai dari ${last}. Tambah ${price} lagi.`;
    if (split) {
      text = `Mulai dari ${last}. Tambah ${price - rest} jadi ${total - rest}. Lalu tambah ${rest}.`;
    } else if (price < 10) {
      text = `Mulai dari ${last}. Lalu hitung ${price} lagi.`;
    }
    expect(breadHelp(two, false)).toEqual({ kind: "own", text });
    expect(breadHelp({ ...two, misses: 3 }, false)).toEqual({
      kind: "own",
      drawing: { jumps: numbers },
      text: `Jadi ${total}.\nKetik ${total}, ya!`,
    });
    expect(numbers).toEqual([...new Set(numbers)].toSorted((a, b) => a - b));
  }
});

test("change from a 100 goes to the next ten, then straight on, with at most five pieces", () => {
  // The totals of 4-2 to 4-4 that pay with a 100.
  for (let total = 51; total < 100; total += 1) {
    const paying = customer([bread(total, 1)], { phase: "change", payment: money(100) });
    const ten = Math.ceil(total / 10) * 10;
    const stops = ten > total && ten < 100;
    expect(breadChangeHelp({ ...paying, changeMisses: 2 })).toEqual({
      kind: "hint",
      text: stops
        ? `Mulai dari ${total}. Hitung ke ${ten}, lalu ke 100.`
        : `Mulai dari ${total}. Hitung sampai 100.`,
    });
    const third = breadChangeHelp({ ...paying, changeMisses: 3 });
    expect(third).toMatchObject({
      text: "Beri:",
      drawing: { jumps: stops ? [total, ten, 100] : [total, 100] },
    });
    const drawing = third?.kind === "own" ? third.drawing : undefined;
    const give: Array<number> = drawing && "jumps" in drawing ? [...(drawing.give ?? [])] : [];
    expect(give.length).toBeLessThanOrEqual(5);
    expect(give.reduce((sum, piece) => sum + piece, 0)).toBe(100 - total);
  }
});

test("counts change from 200 up to the next ten first", () => {
  const items: Array<Item> = [{ kind: "penanak", price: money(184), revealed: true }];
  const asked = customer(items, { phase: "change", payment: money(200), changeMisses: 3 });
  expect(breadChangeHelp(asked)).toMatchObject({
    drawing: { jumps: [184, 190, 200], give: [10, 5, 1] },
  });
});

test("says only the answer of a discount line, from the third miss", () => {
  const half = customer([{ kind: "payung", price: money(24), deal: "half", revealed: true }], {});
  expect(breadHelp(half, false)).toEqual({ kind: "none" });
  expect(breadHelp({ ...half, misses: 3 }, false)).toEqual({
    kind: "own",
    text: "Jadi 12.\nKetik 12, ya!",
  });
});
