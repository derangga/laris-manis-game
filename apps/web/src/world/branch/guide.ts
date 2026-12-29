// Nenek's lines and the tap hand for the first customer of 6-1 to 6-3 (system design: Guides in
// Worlds 2 to 6). Only the percentage, the full boxes and the shells are new.
import { currentLine } from "@laris/game/customer";
import type { Line } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { isGuiding } from "../../shift/guide";
import type { Layout, Point } from "../../shift/layout";
import { boxesOf, branchRow } from "./belt";

function scanLine(sum: Line): string {
  if (sum.op === "%") {
    return m.guide_percent_scan({ percent: sum.percent });
  }
  return sum.op === "×" ? m.guide_box_scan() : m.guide_shells_scan();
}

// Never the price of an item in shells: it is what the child works out.
function sumLine(sum: Line): string | undefined {
  if (sum.op === "%") {
    return sum.percent === 50 ? m.guide_percent_half() : m.guide_percent();
  }
  if (sum.op === "-") {
    const [price = 0, part = 0] = sum.parts;
    return m.guide_percent_new({ price, part });
  }
  if (sum.op === "×") {
    const { count, price } = sum;
    return boxesOf(count).boxes ? m.guide_boxes({ count, price }) : m.guide_loose({ count, price });
  }
  return sum.op === "shells" ? m.guide_shells({ shells: sum.shells }) : undefined;
}

export function branchGuide(
  { shift }: { readonly shift: Shift },
  { wide, view, tips }: Layout,
): { readonly line: string; readonly at: Point } | null {
  if (!isGuiding(shift)) {
    return null;
  }
  const { items } = shift.customer;
  const sum = currentLine(shift.customer);
  if (sum.item !== undefined && !items[sum.item]?.revealed) {
    const place = present(branchRow(items, wide).places[sum.item], "an item's place");
    // On the lower half of the good, right of the "?" on its tag, which is wider under a group.
    const x = place.x + place.width / 2 + (place.group ? 34 : 24);
    return { line: scanLine(sum), at: { x, y: view.height - 62 } };
  }
  const line = sumLine(sum);
  return line === undefined ? null : { line, at: tips.answer };
}
