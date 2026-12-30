// What the branches add to the shift screen. It loads with the world's set.
import { currentLine } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import type { ReceiptState } from "../../ui/Receipt";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import type { OrderParts } from "../set";
import { branchArt } from "./art";
import { BranchBlocks } from "./BranchBlocks";
import { BranchBubble } from "./Bubble";
import { boxesOf, branchLabel } from "./belt";
import { BranchView } from "./BranchView";
import { nameIn } from "./goods";
import { branchGuide } from "./guide";
import { branchHelp } from "./help";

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
  // Each of the first three who count drops a cloth from the sign of 6-4 (village/branch-place.ts).
  cues: (before, after, now) =>
    after.stage === "6-4" && after.served > before.served && after.served <= 3
      ? [{ id: "cloth", at: now }]
      : [],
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
  guide: branchGuide,
  help: branchHelp,
  Blocks: BranchBlocks,
  sum: sumOfLine,
  scan: "scan",
  solidArt: branchArt,
};
