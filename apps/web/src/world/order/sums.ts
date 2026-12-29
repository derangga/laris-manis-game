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
  if (line.op === ":") {
    return `${items[line.item]?.revealed ? line.price : "?"} : 2 =`;
  }
  if (line.op === "shells") {
    return `${items[line.item]?.revealed ? line.shells : "?"} : 5 =`;
  }
  if (line.op === "%") {
    const price = items[line.item]?.revealed ? line.price : "?";
    return `${m.receipt_percent({ percent: line.percent, price })} =`;
  }
  // Its item was scanned for the line before.
  if (line.op === "-") {
    return `${line.parts.join(" − ")} =`;
  }
  // The pieces are seen on the belt, so this one needs no price.
  if (line.op === "free") {
    return m.receipt_pieces({ count: line.count });
  }
  // A sum that adds an item has its price last.
  const hidden = line.item !== undefined && !items[line.item]?.revealed;
  const parts = hidden ? [...line.parts.slice(0, -1), "?"] : line.parts;
  return `${parts.join(" + ")} =`;
}

function labelOf(line: Line) {
  if (line.op === ":") {
    return m.receipt_half;
  }
  if (line.op === "%") {
    return line.percent === 50 ? m.receipt_new_price : m.receipt_off;
  }
  if (line.op === "-") {
    return m.receipt_new_price;
  }
  if (line.op === "shells") {
    return m.receipt_price;
  }
  return line.op === "free" ? m.receipt_paid : m.receipt_total;
}

// In place of the list of prices: the sum on screen.
export function sumReceipt(customer: Customer, typed: string, state: ReceiptState) {
  const line = currentLine(customer);
  const text = sumText(line, customer.items);
  const { length } = linesOf(customer.items);
  const done = !isWaiting(customer) && customer.phase !== "gaveUp";
  const sum = length > 1 ? [text, dots(done ? length : customer.line, length)] : text;
  const unit = line.op === "free" ? m.receipt_unit() : undefined;
  return { sum, label: labelOf(line)(), typed, unit, state };
}

// For the log: both numbers of "+" and "-", each piece's price for "×", one number for the rest.
function pricesOf(line: Line): ReadonlyArray<number> {
  if (line.op === "+" || line.op === "-") {
    return line.parts;
  }
  if (line.op === "×") {
    return Array.from({ length: line.count }, () => line.price);
  }
  if (line.op === "shells") {
    return [line.shells];
  }
  return [line.op === "free" ? line.count : line.price];
}

// The sum on screen, for the playtest log.
export function sumOfLine({ index, customer }: Shift) {
  const line = currentLine(customer);
  // The price of each piece, so that the prices add up to the total, but for a discount or shell line.
  return { customer: index + 1, prices: pricesOf(line), total: line.answer };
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
