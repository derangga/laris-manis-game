import { describe, expect, test } from "bun:test";
import type { Customer } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { changeHelp, nextPiece, piecesFor } from "./help";

const customer = (
  total: number,
  paid: number,
  changeMisses: number,
  phase: Customer["phase"] = "change",
): Customer => ({
  regular: "ibu",
  items: [{ kind: "egg", price: money(total), revealed: true }],
  phase,
  line: 0,
  // A hard total counts for nothing here.
  misses: 3,
  worstMisses: 0,
  changeMisses,
  payment: money(paid),
});

describe("changeHelp", () => {
  test("is nothing before the second wrong change, whatever the total took", () => {
    expect(changeHelp(customer(12, 20, 0))).toBeUndefined();
    expect(changeHelp(customer(12, 20, 1))).toBeUndefined();
    expect(changeHelp(customer(12, 20, 2, "leaving"))).toBeUndefined();
  });

  test.each([
    [12, 20, "Mulai dari 12. Hitung sampai 20."],
    [10, 20, "Mulai dari 10. Hitung sampai 20."],
    [7, 10, "Mulai dari 7. Hitung sampai 10."],
    [7, 20, "Mulai dari 7. Hitung ke 10, lalu ke 20."],
  ])("counts up from %p to %p after the second", (total, paid, text) => {
    expect(changeHelp(customer(total, paid, 2))).toStrictEqual({ kind: "hint", text });
  });

  test("shows the blocks after the third, however many more misses", () => {
    const blocks = { kind: "count", total: money(12), paid: 20 } as const;
    expect(changeHelp(customer(12, 20, 3))).toEqual(blocks);
    expect(changeHelp(customer(12, 20, 9))).toEqual(blocks);
  });
});

test.each([
  [8, [], 5],
  [8, [5], 2],
  [8, [5, 2], 1],
  [8, [1, 1], 5],
  [18, [], 10],
  [8, [5, 2, 1], undefined],
  [8, [10], undefined],
])("the next piece of %p with %p on the tray is %p", (due, tray, piece) => {
  expect(nextPiece(due, tray.map(money))).toBe(piece === undefined ? undefined : money(piece));
});

test("gives the largest pieces first", () => {
  expect(piecesFor(18).map(Number)).toEqual([10, 5, 2, 1]);
  expect(piecesFor(4).map(Number)).toEqual([2, 2]);
});

test("nothing is next on a full tray", () => {
  expect(
    nextPiece(
      12,
      Array.from({ length: 9 }, () => money(1)),
    ),
  ).toBe(money(2));
  expect(
    nextPiece(
      12,
      Array.from({ length: 10 }, () => money(1)),
    ),
  ).toBeUndefined();
});
