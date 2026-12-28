// Nenek's lines and the tap hand for the guided first customer of 4-1, 4-3 and 4-4 (system design:
// Guides in Worlds 2 to 6). Only the new step: the hand is never on one of the two queues. The line
// with the shelf open is the shelf's own.
import { currentLine } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { isGuiding } from "../../shift/guide";
import type { Layout, Point } from "../../shift/layout";
import { beltRow, searching } from "./belt";
import { spotOf } from "./queues";

export function basketGuide(
  { shift }: { readonly shift: Shift },
  layout: Layout,
): { readonly line: string; readonly at: Point } | null {
  const { stage, options, queues, customer } = shift;
  const { wide, view, tips, feet } = layout;
  if (customer.phase === "choosing") {
    if (stage !== "4-3" || !options.guided || queues?.picked !== 0) {
      return null;
    }
    // Halfway between the two, so that the choice stays the child's.
    const x = (spotOf(layout, "left").x + spotOf(layout, "right").x) / 2;
    return { line: m.guide_queues(), at: layout.sides?.hand ?? { x, y: feet.y - 40 } };
  }
  if (!isGuiding(shift) || customer.missing?.open) {
    return null;
  }
  // `up` is from the bottom of the screen: the belt stands on it.
  const onItem = (item: number, right: number, up: number): Point => {
    const place = present(beltRow(customer.items, wide).places[item], "an item's place");
    return { x: place.x + place.width / 2 + right, y: view.height - up };
  };
  const sought = searching(customer);
  if (stage === "4-4") {
    // The hand hangs right of the magnifier, high enough to be seen.
    return { line: m.guide_no_price(), at: onItem(present(sought, "a price to find"), 26, 40) };
  }
  const sum = currentLine(customer);
  if (sum.item !== undefined && !customer.items[sum.item]?.revealed) {
    const line = sum.op === "×" ? m.guide_scan() : m.guide_scan_next();
    return { line, at: onItem(sum.item, 14, 48) };
  }
  if (sum.op === "×") {
    return { line: m.guide_bundle({ count: sum.count, price: sum.price }), at: tips.answer };
  }
  // The discount lines of World 5 never come here: the minimarket has none.
  const [first = 0, second = 0] = sum.op === "+" ? sum.parts : [];
  return { line: m.guide_add({ first, second }), at: tips.answer };
}
