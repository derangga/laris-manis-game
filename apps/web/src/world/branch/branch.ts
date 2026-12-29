// What the branches add to the shift screen. It loads with the world's set.
import { currentLine, isAnswerShown } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isHelping } from "../../shift/help";
import type { Help } from "../../shift/help";
import { isWaiting } from "../../shift/moments";
import { addHelp } from "../bread/help";
import { NenekBlocks } from "../bread/NenekBlocks";
import { OrderBubble } from "../order/Bubble";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import type { OrderParts } from "../set";
import { branchArt } from "./art";
import { BranchView } from "./BranchView";
import { nameIn } from "./goods";

// Undefined before she helps.
export function branchHelp(customer: Customer, wide: boolean): Help | undefined {
  if (customer.phase !== "asking" || !isHelping(customer)) {
    return undefined;
  }
  const line = currentLine(customer);
  // From the bigger number, as in World 5.
  if (line.op === "+") {
    const parts = line.parts.toSorted((a, b) => b - a);
    return addHelp(parts, isAnswerShown(customer), wide);
  }
  // shortcut: plain words for a percentage and a new price, until the help of World 6 (#113).
  const text = isAnswerShown(customer) ? m.nenek_type({ total: line.answer }) : m.nenek_again();
  return { kind: "hint", text };
}

export const branchOrder: OrderParts = {
  View: BranchView,
  Bubble: OrderBubble,
  looks: looksOf,
  // The customer names the discounted item, and says the amount as they pay.
  said({ index, customer }: Shift) {
    if (customer.phase === "paying") {
      return m.customer_pay_amount({ value: Number(customer.payment) });
    }
    const [first] = customer.items;
    if (!isWaiting(customer) || customer.misses > 0 || !first) {
      return undefined;
    }
    // Never a line break between the number and its goods.
    const goods = `1\u00A0${nameIn(first.kind)}`;
    return customer.regular === "syal" ? m.branch_syal({ goods }) : askFor(customer, index, goods);
  },
  receipt: sumReceipt,
  padLabels: () => undefined,
  // The guide of 6-1 is #117.
  guide: () => null,
  help: branchHelp,
  Blocks: NenekBlocks,
  sum: sumOfLine,
  scan: "scan",
  solidArt: branchArt,
};
