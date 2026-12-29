import { expect, test } from "bun:test";
import type { Item } from "@laris/game/customer";
import "@laris/game/deals";
import { money } from "@laris/game/money";
import { start } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import messages from "../../../messages/id.json";
import { dealLabel, isMarked, isSolved } from "./labels";

// Percentages start in World 6 (system design: What the screens show).
test("no text says 50%", () => {
  const saying = Object.entries(messages).filter(([, text]) =>
    JSON.stringify(text).includes("50%"),
  );
  expect(saying.map(([key]) => key)).toEqual(["card_about_6_1"]);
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

test("the free pieces are marked while Nenek explains them, and a half price only once solved", () => {
  const marked = (stage: StageId, guided: boolean, misses: number, revealed = true) => {
    const shift = start(stage, { players: "solo", timer: true, patient: false, guided }, 42, 0);
    const items = shift.customer.items.map((one) => ({ ...one, revealed }));
    return isMarked({ ...shift, customer: { ...shift.customer, items, misses } });
  };
  expect(marked("5-2", true, 0, false)).toBe(false);
  expect(marked("5-2", true, 0)).toBe(true);
  expect(marked("5-2", false, 1)).toBe(false);
  expect(marked("5-2", false, 2)).toBe(true);
  expect(marked("5-1", true, 2)).toBe(false);
});
