// Nenek's lines and the tap hand for the first customer of 5-1 and 5-2 (system design: Guides in
// Worlds 2 to 6). Only the discount is new.
import { currentLine, paidPieces } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { isGuiding } from "../../shift/guide";
import type { Layout, Point } from "../../shift/layout";
import { dealRow } from "./belt";

export function dealGuide(
  { shift }: { readonly shift: Shift },
  { wide, view, tips }: Layout,
): { readonly line: string; readonly at: Point } | null {
  if (!isGuiding(shift)) {
    return null;
  }
  const { customer } = shift;
  const sum = currentLine(customer);
  // The pieces to pay for and their multiplication are of the same item, scanned once.
  if (sum.item !== undefined && !customer.items[sum.item]?.revealed) {
    const line = sum.op === ":" ? m.guide_half_scan() : m.guide_free_scan();
    const place = present(dealRow(customer.items, wide).places[sum.item], "an item's place");
    // On the lower half of the good: the belt stands on the bottom of the screen.
    return { line, at: { x: place.x + place.width / 2 + 14, y: view.height - 48 } };
  }
  const at = tips.answer;
  if (sum.op === ":") {
    return { line: m.guide_half({ price: sum.price }), at };
  }
  if (sum.op === "free") {
    // The word after the box moves it to the left.
    const box = { ...at, x: at.x - 46 };
    return { line: m.guide_free({ free: sum.count - paidPieces(sum.count) }), at: box };
  }
  // No addition is guided.
  return sum.op === "×"
    ? { line: m.guide_free_times({ count: sum.count, price: sum.price }), at }
    : null;
}
