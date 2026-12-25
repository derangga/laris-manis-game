// What the worlds with sums of their own share: the receipt, the playtest log and the orders' words.
import { currentLine, customerAt, linesOf } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import type { ReceiptState } from "../../ui/Receipt";
import { dots } from "./dots";

// The number of pieces comes first, as in school. A price is a "?" until it was looked at.
function sumText(line: Line, items: Customer["items"]): string {
  if (line.op === "×") {
    return `${line.count} × ${items[line.item]?.revealed ? line.price : "?"} =`;
  }
  // A sum that adds an item has its price last.
  const hidden = line.item !== undefined && !items[line.item]?.revealed;
  const parts = hidden ? [...line.parts.slice(0, -1), "?"] : line.parts;
  return `${parts.join(" + ")} =`;
}

// In place of the list of prices: the sum on screen.
export function sumReceipt(customer: Customer, typed: string, state: ReceiptState) {
  const text = sumText(currentLine(customer), customer.items);
  const { length } = linesOf(customer.items);
  const done = !isWaiting(customer) && customer.phase !== "gaveUp";
  const sum = length > 1 ? [text, dots(done ? length : customer.line, length)] : text;
  return { sum, label: m.receipt_total(), typed, state };
}

// The sum on screen, for the playtest log.
export function sumOfLine({ index, customer }: Shift) {
  const line = currentLine(customer);
  // The price of each piece, so that the prices always add up to the total.
  const prices =
    line.op === "+" ? line.parts : Array.from({ length: line.count }, () => line.price);
  return { customer: index + 1, prices, total: line.answer };
}

// Who can come in this stage, so that the atlas holds nobody else.
export const looksOf = (stage: StageId) => [
  ...new Set(Array.from({ length: 16 }, (_, i) => customerAt(stage, 1, i).regular)),
];

const PHRASES = [m.bread_buy, m.bread_ask, m.bread_want];
const OWN_PHRASE: Partial<Record<Customer["regular"], typeof m.bread_buy>> = {
  pos: m.bread_pos,
  guru: m.bread_guru,
  kribo: m.bread_kribo,
};

// How this customer asks for `goods`, the customer number `index` of the shift.
export const askFor = ({ regular }: Customer, index: number, goods: string) =>
  (OWN_PHRASE[regular] ?? PHRASES[index % PHRASES.length] ?? m.bread_buy)({ bread: goods });
