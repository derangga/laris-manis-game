import { expect, test } from "bun:test";
import "@laris/game/branch";
import { customerAt } from "@laris/game/customer";
import type { Item } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { scannerAt } from "../basket/belt";
import { branchLabel, branchRow, isSolved } from "./belt";

test("every order of 6-1 stands before the scanner, one item beside the next", () => {
  for (let seed = 1; seed <= 100; seed++) {
    const { items } = customerAt("6-1", seed, 0);
    for (const wide of [true, false]) {
      let end = 0;
      for (const { x, width } of branchRow(items, wide).places) {
        expect(x).toBeGreaterThanOrEqual(end);
        end = x + width;
      }
      expect(end).toBeLessThanOrEqual(scannerAt(wide).x);
    }
  }
});

test("a label gives the new price only once it is worked out", () => {
  const item: Item = { kind: "jaket", price: money(80), percent: 25, revealed: true };
  expect(branchLabel({ ...item, revealed: false }, false)).toBe("Pindai jaket");
  expect(branchLabel(item, false)).toBe("jaket, harga 80, diskon 25%");
  expect(branchLabel(item, true)).toBe("jaket, harga 80, jadi 60");
});

test("a new price is worked out after its last line, never for one who gave up", () => {
  const { items } = customerAt("6-1", 7, 0);
  // 25%: the amount off, the new price, then the adding.
  const solved = (line: number, phase: "asking" | "paying" | "gaveUp") =>
    isSolved({ items, line, phase }, 0);
  expect([solved(0, "asking"), solved(1, "asking"), solved(2, "asking")]).toEqual([
    false,
    false,
    true,
  ]);
  expect([solved(0, "paying"), solved(0, "gaveUp")]).toEqual([true, false]);
});
