// What a world with groups of bread adds to the shift screen. It loads with the world's set.
import { currentLine, customerAt } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import type { ReceiptState } from "../../ui/Receipt";
import { BreadBubble, BreadView } from "./BreadView";
import { breadOf } from "./goods";
import { breadHelp } from "./help";
import { NenekBlocks } from "./NenekBlocks";

// The number of pieces comes first, as in school. A price is a "?" until it was looked at.
function sumText(line: Line, items: Customer["items"]): string {
  if (line.op === "+") {
    return `${line.parts.join(" + ")} =`;
  }
  return `${line.count} × ${items[line.item]?.revealed ? line.price : "?"} =`;
}

const PHRASES = [m.bread_buy, m.bread_ask, m.bread_want];
const OWN_PHRASE: Partial<Record<Customer["regular"], typeof m.bread_buy>> = {
  pos: m.bread_pos,
  guru: m.bread_guru,
};

export const bread = {
  View: BreadView,
  // The bubble, with the name of a new customer above it.
  Bubble: BreadBubble,
  // Who can come in this stage, so that the atlas holds nobody else.
  looks: (stage: StageId) => [
    ...new Set(Array.from({ length: 16 }, (_, i) => customerAt(stage, 1, i).regular)),
  ],
  // Undefined where the customer says what every customer says.
  said({ index, customer: { regular, items, phase, misses } }: Shift) {
    if (phase !== "asking" || misses > 0) {
      return undefined;
    }
    const wanted = items
      .map(({ count, kind }) => `${count} ${breadOf(kind).name().toLowerCase()}`)
      .reduce((all, next) => m.bread_and({ first: all, second: next }));
    const phrase = OWN_PHRASE[regular] ?? PHRASES[index % PHRASES.length] ?? m.bread_buy;
    return phrase({ bread: wanted });
  },
  // In place of the list of prices.
  receipt(customer: Customer, typed: string, state: ReceiptState) {
    const sum = sumText(currentLine(customer), customer.items);
    return { sum, label: m.receipt_total(), typed, state };
  },
  help: breadHelp,
  Blocks: NenekBlocks,
  // The sum on screen, for the playtest log.
  sum({ index, customer }: Shift) {
    const line = currentLine(customer);
    // The price of each piece, so that the prices always add up to the total.
    const prices =
      line.op === "+" ? line.parts : Array.from({ length: line.count }, () => line.price);
    return { customer: index + 1, prices, total: line.answer };
  },
};
