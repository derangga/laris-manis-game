// Nenek's lines and the tap hand for the guided first customer of 3-1 and 3-3 (game proposal:
// Guides in Worlds 2 to 6). Only the new step: the hand is never on one tray.
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { isGuiding } from "../../shift/guide";
import type { Layout, Point } from "../../shift/layout";
import { boxAcross, trayRow } from "./packing";

export function breadGuide(
  { shift, hud }: { readonly shift: Shift; readonly hud: { readonly closed: boolean } },
  { wide, view, tips }: Layout,
): { readonly line: string; readonly at: Point } | null {
  if (!isGuiding(shift)) {
    return null;
  }
  const { phase, items, packing } = shift.customer;
  // Just past the box, so that no piece is under the hand. It stays put as a box closes.
  const across = boxAcross(wide);
  const box = { x: across.left + across.width + 6, y: view.height - 124 };
  if (phase === "packing") {
    const { trays, placed, misses } = present(packing, "trays");
    // Her hand on a tray, or her words about Hapus, are the help then.
    if (misses >= 3) {
      return null;
    }
    if (placed.length === 0) {
      // Between the tags of two trays, so that it shows the row.
      const { left, width } = trayRow(trays.length, wide);
      const x = left + Math.floor(trays.length / 2) * (width + 4);
      return { line: m.guide_pack(), at: { x, y: view.height - 44 } };
    }
    return { line: m.guide_box(), at: box };
  }
  if (packing) {
    // The answer box comes after the green second.
    return { line: m.guide_full(), at: hud.closed ? box : tips.answer };
  }
  const { count = 1, price, revealed } = present(items[0], "a bread");
  if (revealed) {
    // Stays while digits are typed: Oke is known from 1-1.
    return { line: m.guide_times({ count, price }), at: tips.answer };
  }
  // On the right of the smallest group, so the same place for every number of pieces.
  return { line: m.guide_peek({ count }), at: { x: wide ? 178 : 136, y: view.height - 90 } };
}
