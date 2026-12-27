import { expect, test } from "bun:test";
import type { Item } from "@laris/game/customer";
import { money } from "@laris/game/money";
import messages from "../../../messages/id.json";
import { dealLabel, isSolved } from "./labels";

// Percentages start in World 6 (game proposal: Discounts).
test("no text says 50%", () => {
  expect(Object.values(messages).filter((text) => JSON.stringify(text).includes("50%"))).toEqual(
    [],
  );
});

const item = (changes: Partial<Item>): Item => ({
  kind: "payung",
  price: money(24),
  deal: "half",
  revealed: true,
  ...changes,
});

test("a label gives the answer only once it is solved", () => {
  expect(dealLabel(item({ revealed: false }), false)).toBe("Pindai payung");
  expect(dealLabel(item({}), false)).toBe("payung, harga 24, setengah harga");
  expect(dealLabel(item({}), true)).toBe("payung, harga 24, jadi 12");
  const shirts = item({ kind: "kaus", price: money(7), count: 6, deal: "free" });
  expect(dealLabel({ ...shirts, revealed: false }, false)).toBe("Pindai 6 kaus");
  expect(dealLabel(shirts, false)).toBe("6 kaus, harga satu 7");
  expect(dealLabel(shirts, true)).toBe("6 kaus, harga satu 7, 2 gratis");
});

test("the discount is solved after the first sum, never for one who gave up", () => {
  expect(isSolved({ phase: "asking", line: 0 })).toBe(false);
  expect(isSolved({ phase: "asking", line: 1 })).toBe(true);
  expect(isSolved({ phase: "paying", line: 0 })).toBe(true);
  expect(isSolved({ phase: "gaveUp", line: 0 })).toBe(false);
});
