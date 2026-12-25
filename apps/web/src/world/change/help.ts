// Nenek's help with change, after wrong change (game proposal: When an answer is wrong).
import { DRAWER, MOST_PIECES } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import type { Money } from "@laris/game/money";
import { m } from "../../paraglide/messages.js";
import { isHelping } from "../../shift/help";
import type { Help } from "../../shift/help";

// The largest piece that still fits. None once the sum is there, when there is too much, or on a full
// tray.
export function nextPiece(due: number, tray: ReadonlyArray<Money>): Money | undefined {
  if (tray.length === MOST_PIECES) {
    return undefined;
  }
  const left = tray.reduce<number>((rest, piece) => rest - piece, due);
  return DRAWER.findLast((piece) => piece <= left);
}

// The fewest pieces with that sum, the largest first.
export function piecesFor(amount: number): Array<Money> {
  const pieces: Array<Money> = [];
  for (let next = nextPiece(amount, pieces); next; next = nextPiece(amount, pieces)) {
    pieces.push(next);
  }
  return pieces;
}

// Undefined before the second miss: until then only the customer looks puzzled.
export function changeHelp(customer: Customer): Help | undefined {
  const { phase, changeMisses, items, payment } = customer;
  if (phase !== "change" || !isHelping(customer)) {
    return undefined;
  }
  const total = totalOf(items);
  const paid = Number(payment);
  if (changeMisses > 2) {
    return { kind: "count", total, paid };
  }
  const text =
    total < 10 && paid === 20 ? m.change_hint_ten({ total }) : m.change_hint({ total, paid });
  return { kind: "hint", text };
}
