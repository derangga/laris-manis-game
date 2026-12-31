import { expect, mock, test } from "bun:test";
import { money } from "@laris/game/money";
import { start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import "@laris/game/bread";
import { m } from "../../paraglide/messages.js";

// Run from the root, bun test reads no JSX setting and would take the groups for React's.
await mock.module("./BreadView", () => ({ BreadView: () => null }));
await mock.module("../order/Bubble", () => ({ OrderBubble: () => null }));
await mock.module("../order/dots", () => ({ dots: () => null }));
await mock.module("./PackingView", () => ({ PackingView: () => null }));
await mock.module("./NenekBlocks", () => ({ NenekBlocks: () => null }));
await mock.module("./WeddingCake", () => ({ WeddingCake: () => null }));
await mock.module("./picture-art", () => ({ breadPictures: {} }));
const { bread } = await import("./bread");

const first = start("3-2", { players: "solo", timer: true, patient: false, guided: false }, 1, 0);

// 13 donuts, so three lines: 10 x 3, 3 x 3 and both together.
const at = (line: number, revealed = true, misses = 0): Shift => ({
  ...first,
  customer: {
    ...first.customer,
    items: [{ kind: "donat", price: money(3), count: 13, revealed }],
    line,
    misses,
  },
});

test("the receipt and the log follow the line on screen", () => {
  // Three lines, so the dots stand beside the sum.
  expect(bread.receipt(at(0, false).customer, "", "typing").sum).toEqual(["10 × ? =", null]);
  expect(bread.receipt(at(1).customer, "", "typing").sum).toEqual(["3 × 3 =", null]);
  expect(bread.receipt(at(2).customer, "", "typing").sum).toEqual(["30 + 9 =", null]);
  expect(bread.sum(at(1))).toEqual({ customer: 1, prices: [3, 3, 3], total: money(9) });
});

test("the customer says the pieces until a wrong answer, then Nenek hints", () => {
  expect(bread.said(at(1))).toBe(m.bread_guru({ bread: "13 donat" }));
  expect(bread.said(at(0, true, 1))).toBeUndefined();
  expect(bread.help(at(0, true, 1).customer, false)).toBeUndefined();
  expect(bread.help(at(0, true, 3).customer, false)?.kind).toBe("own");
});
