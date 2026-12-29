// What the branches add to the shift screen. It loads with the world's set.
import { currentLine, isAnswerShown } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import type { ReceiptState } from "../../ui/Receipt";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isHelping } from "../../shift/help";
import type { Help } from "../../shift/help";
import { isWaiting } from "../../shift/moments";
import { addHelp } from "../bread/help";
import { NenekBlocks } from "../bread/NenekBlocks";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import type { OrderParts } from "../set";
import { branchArt } from "./art";
import { BranchBubble } from "./Bubble";
import { boxesOf, branchLabel } from "./belt";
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
  // shortcut: plain words for a percentage, a new price and shells, until the help of World 6 (#113).
  const again = line.op === "shells" ? m.nenek_shells : m.nenek_again;
  const text = isAnswerShown(customer) ? m.nenek_type({ total: line.answer }) : again();
  return { kind: "hint", text };
}

// Under a sum of boxes, how many boxes or how many loose pieces it is.
export function branchReceipt(customer: Customer, typed: string, state: ReceiptState) {
  const receipt = sumReceipt(customer, typed, state);
  const line = currentLine(customer);
  if (line.op !== "×") {
    return receipt;
  }
  // A line is of the full boxes or of the loose pieces, never of both.
  const { boxes, loose } = boxesOf(line.count);
  // A few bracelets are a "Jumlah": their price was in shells.
  if (!boxes && customer.items[line.item]?.shells) {
    return receipt;
  }
  const label = boxes ? m.receipt_boxes({ count: boxes }) : m.receipt_pieces({ count: loose });
  return { ...receipt, label };
}

// Those who ask in words of their own.
const OWN_WORDS: Partial<Record<Customer["regular"], typeof m.branch_syal>> = {
  syal: m.branch_syal,
  dalang: m.branch_dalang,
  selancar: m.branch_selancar,
};

export const branchOrder: OrderParts = {
  View: BranchView,
  Bubble: BranchBubble,
  looks: looksOf,
  // The customer names the discounted item or the boxed one, and says the amount as they pay.
  said({ index, customer }: Shift) {
    if (customer.phase === "paying") {
      return m.customer_pay_amount({ value: Number(customer.payment) });
    }
    const [first] = customer.items;
    if (!isWaiting(customer) || customer.misses > 0 || !first) {
      return undefined;
    }
    // Never a line break between the number and its goods.
    const goods = `${first.count ?? 1}\u00A0${nameIn(first.kind)}`;
    const own = OWN_WORDS[customer.regular];
    return own ? own({ goods }) : askFor(customer, index, goods);
  },
  receipt: branchReceipt,
  // As the button says it, so never the price in coins of one in shells.
  priceSaid: (item) => branchLabel({ ...item, revealed: true }, false),
  padLabels: () => undefined,
  // The guide of 6-1 is #117.
  guide: () => null,
  help: branchHelp,
  Blocks: NenekBlocks,
  sum: sumOfLine,
  scan: "scan",
  solidArt: branchArt,
};
