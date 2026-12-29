import { expect, test } from "bun:test";
import "@laris/game/branch";
import { customerAt } from "@laris/game/customer";
import type { Item } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { start } from "@laris/game/shift";
import { scannerAt } from "../basket/belt";
import { branchLabel, branchRow, isSolved } from "./belt";
import { puppetSays } from "./puppet";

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

test("three boxes, five loose pieces and a shirt end where the scanner starts", () => {
  const widest = [{ count: 35 }, {}];
  const [group, shirt] = branchRow(widest, false).places;
  expect([group?.width, shirt?.width]).toEqual([157, 60]);
  // The tag of a shirt of 100 is 69 wide, more than the shirt (answer 6 of the plan).
  expect(shirt!.x + 69).toBeLessThanOrEqual(scannerAt(false).x);
  // As 6-2 orders them: 1 to 3 boxes and 2 to 5 loose pieces.
  for (const count of [10, 20, 30].flatMap((full) => [2, 3, 4, 5].map((loose) => full + loose))) {
    for (const wide of [true, false]) {
      const { places } = branchRow([{ count }, {}], wide);
      expect(places[1]!.x + places[1]!.width).toBeLessThanOrEqual(scannerAt(wide).x);
      const group = places[0]!.group!;
      expect([group.boxes.length, group.spots.length]).toEqual([
        Math.floor(count / 10),
        count % 10,
      ]);
      for (const { y } of [...group.boxes, ...group.spots]) {
        expect(y).toBeGreaterThanOrEqual(0);
      }
    }
  }
});

test("a group of boxes says its boxes, its loose pieces and the price of one", () => {
  const item: Item = { kind: "bakpia", price: money(6), count: 24, revealed: false };
  expect(branchLabel(item, false)).toBe("Pindai 2 kotak dan 4 bakpia");
  expect(branchLabel({ ...item, revealed: true }, false)).toBe(
    "2 kotak dan 4 bakpia, harga satu 6",
  );
});

test("the puppet speaks on the first order only, and not after a wrong answer", () => {
  const shift = start("6-2", { players: "solo", timer: true, patient: false, guided: false }, 1, 0);
  const says = (index: number, misses = 0) =>
    puppetSays({ ...shift, index, customer: { ...shift.customer, misses } })?.toString();
  const other = puppetSays({ ...shift, customer: { ...shift.customer, regular: "ibu" } });
  expect([says(0), says(1), says(0, 1), other]).toEqual([
    "Banyak amat!",
    undefined,
    undefined,
    undefined,
  ]);
});
