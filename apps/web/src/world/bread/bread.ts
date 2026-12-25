// What a world with groups of bread adds to the shift screen. It loads with the world's set.
import { giftBox } from "@laris/art/bakery-packing";
import { bakeryGarland } from "@laris/art/bakery-scene";
import { currentLine, customerAt, linesOf } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import { packed } from "@laris/game/bread";
import type { Shift } from "@laris/game/shift";
import type { ItemKind, StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import type { ReceiptState } from "../../ui/Receipt";
import { BreadBubble, BreadView } from "./BreadView";
import { breadOf } from "./goods";
import { breadGuide } from "./guide";
import { breadHelp } from "./help";
import { NenekBlocks } from "./NenekBlocks";
import { heard, parcel, solve } from "./packing";
import { dots } from "./PackingView";
import { WeddingCake } from "./WeddingCake";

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
  kribo: m.bread_kribo,
};

// At the wedding a customer says the short names.
const SHORT: Partial<Record<ItemKind, () => string>> = {
  sus: m.short_sus,
  cokelat: m.short_cokelat,
  tawar: m.short_tawar,
};
const shortOf = (kind: ItemKind) => SHORT[kind]?.() ?? breadOf(kind).name().toLowerCase();

// The flowers and the cake of the wedding stage.
export const wedding = (stage: StageId) =>
  stage === "3-4" ? { garland: bakeryGarland, Cake: WeddingCake } : undefined;

export const bread = {
  View: BreadView,
  // The bubble, with the name of a new customer above it.
  Bubble: BreadBubble,
  // Who can come in this stage, so that the atlas holds nobody else.
  looks: (stage: StageId) => [
    ...new Set(Array.from({ length: 16 }, (_, i) => customerAt(stage, 1, i).regular)),
  ],
  // Undefined where the customer says what every customer says.
  said({ stage, index, customer }: Shift) {
    const { regular, items, misses } = customer;
    if (!isWaiting(customer) || misses > 0) {
      return undefined;
    }
    if (wedding(stage)) {
      const order = items.map(({ count, kind }) => `${count} ${shortOf(kind)}`).join(", ");
      // With "cokelat" the line with "Pesan" wraps on a small phone.
      const long = items.some(({ kind }) => kind === "cokelat");
      return (long ? m.bread_wedding_long : m.bread_wedding)({ bread: order });
    }
    const wanted = items
      .map(({ count, kind }) => `${count} ${breadOf(kind).name().toLowerCase()}`)
      .reduce((all, next) => m.bread_and({ first: all, second: next }));
    const phrase = OWN_PHRASE[regular] ?? PHRASES[index % PHRASES.length] ?? m.bread_buy;
    return phrase({ bread: wanted });
  },
  // In place of the list of prices. With the trays on screen it counts full boxes, never pieces.
  receipt(
    customer: Customer,
    typed: string,
    state: ReceiptState,
    hud?: { readonly packing: boolean; readonly closed: boolean },
  ) {
    if (hud?.packing) {
      const boxes = `${packed(customer).full}/${customer.packing?.boxes}`;
      const full: ReceiptState = hud.closed ? "right" : "typing";
      return { sum: m.pack_ten(), label: m.pack_boxes(), typed: boxes, state: full };
    }
    const text = sumText(currentLine(customer), customer.items);
    const { length } = linesOf(customer.items);
    const done = !isWaiting(customer) && customer.phase !== "gaveUp";
    const sum = length > 1 ? [text, dots(done ? length : customer.line, length)] : text;
    return { sum, label: m.receipt_total(), typed, state };
  },
  // Hapus takes back a tray, not a digit.
  padLabels: (packing: boolean) => (packing ? { del: m.pack_back() } : undefined),
  guide: breadGuide,
  help: breadHelp,
  Blocks: NenekBlocks,
  // Packing (design: BakeryShiftScreen), and the closed boxes on the canvas.
  gift: giftBox,
  heard,
  parcel,
  solve,
  // The sum on screen, for the playtest log.
  sum({ index, customer }: Shift) {
    const line = currentLine(customer);
    // The price of each piece, so that the prices always add up to the total.
    const prices =
      line.op === "+" ? line.parts : Array.from({ length: line.count }, () => line.price);
    return { customer: index + 1, prices, total: line.answer };
  },
};
