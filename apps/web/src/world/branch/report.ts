// The words and the help of the profit report, which ends a passed shift of World 6.
import { isAnswerShown } from "@laris/game/customer";
import { isHelpingProfit, reportOf } from "@laris/game/report";
import type { Report } from "@laris/game/report";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import type { Help } from "../../shift/help";
import type { ReceiptState } from "../../ui/Receipt";

// Where the report is, and where its ticket goes.
const CITIES: Partial<Record<StageId, readonly [here: () => string, to: () => string]>> = {
  "6-1": [m.city_bandung, m.city_yogya],
  "6-2": [m.city_yogya, m.city_bali],
  "6-3": [m.city_bali, m.city_jakarta],
  "6-4": [m.city_jakarta, m.city_warung],
};
// After the last stage the ticket is the way home.
const isHome = (stage: StageId) => stage === "6-4";

export function ticketFor(stage: StageId) {
  return {
    line: isHome(stage) ? m.ticket_home() : m.ticket_to(),
    city: CITIES[stage]?.[1]() ?? "",
  };
}

// Nenek stops at the next hundred, or else after the tens.
function jumpsUp({ cost, sold, profit }: Report): ReadonlyArray<number> {
  const hundred = (Math.floor(cost / 100) + 1) * 100;
  const middle = hundred < sold ? hundred : cost + Math.floor(profit / 10) * 10;
  return middle > cost && middle < sold ? [cost, middle, sold] : [cost, sold];
}

// What her bubble says: the question, her three steps, and the cheer.
export function profitSays(stage: StageId, report: Report): Help & { readonly text: string } {
  const { sold, cost, profit, misses, solved } = report;
  if (solved) {
    const cheer = isHome(stage) ? m.report_home : m.report_right;
    return { kind: "hint", text: cheer({ profit }) };
  }
  if (!isHelpingProfit(report)) {
    const text = misses ? m.report_again() : m.report_ask({ sold, cost });
    return { kind: "hint", text };
  }
  const jumps = jumpsUp(report);
  if (isAnswerShown(report)) {
    return { kind: "own", drawing: { jumps }, text: m.nenek_type({ total: profit }) };
  }
  const [, middle] = jumps;
  const text =
    jumps.length > 2 && middle !== undefined
      ? m.change_hint_jump({ total: cost, ten: middle, paid: sold })
      : m.change_hint({ total: cost, paid: sold });
  return { kind: "hint", text };
}

const receiptState = ({ misses, solved }: Report, typed: string): ReceiptState => {
  if (solved) {
    return "right";
  }
  return misses > 0 && !typed ? "wrong" : "typing";
};

export const profit = {
  of: reportOf,
  helping: isHelpingProfit,
  sign: (stage: StageId) => m.report_sign({ city: CITIES[stage]?.[0]() ?? "" }),
  receipt: (report: Report, typed: string) => ({
    sum: `${report.sold} − ${report.cost} =`,
    label: m.report_profit(),
    typed,
    state: receiptState(report, typed),
  }),
};
