// Nenek's line and the tap hand for the guided first customer of a world with change (game
// proposal: Guides in Worlds 2 to 6). The hand is never on a coin or a slot.
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isGuiding } from "../../shift/guide";
import type { Layout, Point } from "../../shift/layout";
import type { ChangeStep } from "../../shift/moments";
import { changeHelp } from "./help";
import type { Tray } from "./tray";

// Where the drawer and the tray lie across the screen (mockup's numbers).
export const acrossOf = (wide: boolean) =>
  wide
    ? { drawer: { left: 14, width: 462 }, tray: { left: 22, width: 446 } }
    : { drawer: { left: 4, width: 400 }, tray: { left: 10, width: 280 } };

export function changeGuide(
  {
    shift,
    tray,
    hud,
  }: {
    readonly shift: Shift;
    readonly tray: Tray;
    readonly hud: { readonly step: ChangeStep | undefined };
  },
  { wide, view, tips }: Layout,
): { readonly line: string; readonly at: Point } | null {
  // Her ring on the next slot is the one hand then.
  if (!isGuiding(shift, hud.step) || changeHelp(shift.customer)?.kind === "count") {
    return null;
  }
  const { drawer, tray: box } = acrossOf(wide);
  if (tray.length === 0) {
    // The corner of the drawer's frame: the drawer is 88 high (change.css).
    const at = { x: drawer.left + drawer.width - 5, y: view.height - 83 };
    return { line: m.guide_drawer(), at };
  }
  // Counted in pieces, never by their sum: a hand that moves at the right sum tells the answer.
  if (tray.length === 1) {
    // The top right corner of the tray, clear of the drawer's slots.
    return { line: m.guide_tray(), at: { x: box.left + box.width - 2, y: view.height - 141 } };
  }
  return { line: m.guide_change_ok(), at: tips.ok };
}
