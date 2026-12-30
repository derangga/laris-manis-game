import { expect, test } from "bun:test";
import "@laris/game/branch";
import { customerAt, shells } from "@laris/game/customer";
import type { Item } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { StageId } from "@laris/game/stages";
import { start } from "@laris/game/shift";
import { scannerAt } from "../basket/belt";
import { branchOrder } from "./branch";
import { beltPrice, branchLabel, branchRow, isSolved, screenPrice } from "./belt";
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

test("five bracelets, a beach cloth and a shirt of 100 end where the scanner starts", () => {
  const items = [{ count: 5, shells: shells(40) }, { price: money(60) }, { price: money(100) }];
  const { places } = branchRow(items, false);
  expect(places.map(({ x, width }) => [x, width])).toEqual([
    [4, 101],
    [109, 54],
    [167, 69],
  ]);
  expect(places[2]!.x + places[2]!.width).toBe(scannerAt(false).x);
  for (let seed = 1; seed <= 100; seed++) {
    for (const wide of [true, false]) {
      const row = branchRow(customerAt("6-3", seed, 0).items, wide).places;
      expect(row.at(-1)!.x + row.at(-1)!.width).toBeLessThanOrEqual(scannerAt(wide).x);
      // Bracelets are loose pieces, one for each, and never a box.
      expect(row[0]!.group!.boxes).toEqual([]);
    }
  }
});

const BRACELETS: Item = {
  kind: "gelang",
  price: money(8),
  shells: shells(40),
  count: 4,
  revealed: true,
};

test("a price in shells says kerang, and the price in coins comes only after its sum", () => {
  const items = [BRACELETS, { kind: "kain" as const, price: money(60), revealed: false }];
  const solved = (line: number) => isSolved({ items, line, phase: "asking" }, 0);
  expect([solved(0), solved(1)]).toEqual([false, true]);
  expect(branchLabel({ ...BRACELETS, revealed: false }, false)).toBe("Pindai 4 gelang");
  expect(branchLabel(BRACELETS, false)).toBe("4 gelang, harga satu 40 kerang");
  expect(branchLabel(BRACELETS, true)).toBe("4 gelang, harga satu 8");
  // The tag, then the scanner.
  expect([screenPrice(BRACELETS, false), screenPrice(BRACELETS, true)]).toEqual([
    undefined,
    money(8),
  ]);
  expect([Number(beltPrice(BRACELETS, false)), Number(beltPrice(BRACELETS, true))]).toEqual([
    40, 8,
  ]);
});

test("in 6-4 three full boxes end at 194 with a jacket, and at 236 with a jacket and a bajaj", () => {
  const percent = branchRow([{ count: 30 }, { percent: 50 }], false).places;
  expect(percent.map(({ x, width }) => [x, width])).toEqual([
    [4, 78],
    [90, 104],
  ]);
  const shelled = [{ count: 30, shells: shells(45) }, { price: money(100) }, { price: money(55) }];
  const last = branchRow(shelled, false).places.at(-1)!;
  expect(last.x + last.width).toBe(scannerAt(false).x);
  const boxes: Item = { kind: "bakpia", price: money(8), count: 30, revealed: true };
  expect(branchLabel(boxes, false)).toBe("3 kotak bakpia, harga satu 8");
  // Every order can be said, and no price in coins before its sum.
  let inShells = 0;
  for (let seed = 1; seed <= 200; seed++) {
    for (const item of customerAt("6-4", seed, 0).items) {
      const said = branchLabel({ ...item, revealed: true }, false);
      if (item.shells) {
        inShells++;
        expect(said).toEndWith(`harga satu ${item.shells} kerang`);
        expect([screenPrice(item, false), Number(beltPrice(item, false))]).toEqual([
          undefined,
          Number(item.shells),
        ]);
      }
    }
  }
  expect(inShells).toBeGreaterThan(0);
  // The tag of one box is wider than the box, and stays on the screen.
  const [one] = branchRow([{ count: 10 }, { percent: 50 }], false).places;
  expect([one!.x, one!.width]).toEqual([4, 62]);
});

test("a cloth falls in 6-4 for each of the first three who count", () => {
  const cuesOf = (stage: StageId, served: number, counted: number) => {
    const shift = {
      ...start(stage, { players: "solo", timer: true, patient: false, guided: false }, 1, 0),
      served,
    };
    return branchOrder.cues!(shift, { ...shift, served: served + counted }, 5);
  };
  expect([0, 1, 2].map((served) => cuesOf("6-4", served, 1))).toEqual(
    Array.from({ length: 3 }, () => [{ id: "cloth", at: 5 }]),
  );
  // The sign has three cloths, and one whose answer was shown drops none.
  expect([cuesOf("6-4", 3, 1), cuesOf("6-4", 1, 0), cuesOf("6-1", 0, 1)]).toEqual([[], [], []]);
});
