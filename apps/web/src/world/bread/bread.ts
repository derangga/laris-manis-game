// What a world with groups of bread adds to the shift screen. It loads with the world's set.
import type { Drawing } from "@laris/art/format";
import type { Customer } from "@laris/game/customer";
import { packed } from "@laris/game/bread";
import type { Shift } from "@laris/game/shift";
import type { ItemKind, StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import type { ReceiptState } from "../../ui/Receipt";
import { OrderBubble } from "../order/Bubble";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import { BreadView } from "./BreadView";
import { breadOf } from "./goods";
import { breadGuide } from "./guide";
import { breadHelp } from "./help";
import { NenekBlocks } from "./NenekBlocks";
import { heard, holds, parcel, solve } from "./packing";
import { solidBreadArt } from "./solid-art";
import { WeddingCake } from "./WeddingCake";

// At the wedding a customer says the short names.
const SHORT: Partial<Record<ItemKind, () => string>> = {
  sus: m.short_sus,
  cokelat: m.short_cokelat,
  tawar: m.short_tawar,
};
const shortOf = (kind: ItemKind) => SHORT[kind]?.() ?? breadOf(kind).name().toLowerCase();

// The flowers and the cake of the wedding stage.
export type Wedding = {
  readonly Cake: typeof WeddingCake;
  // Their drawings, which only the flat look has.
  readonly Tiers?: Parameters<typeof WeddingCake>[0]["Tiers"];
  readonly garland?: Drawing;
};

export const wedding = (stage: StageId): Wedding | undefined =>
  stage === "3-4" ? { Cake: WeddingCake } : undefined;

export const bread = {
  View: BreadView,
  Bubble: OrderBubble,
  looks: looksOf,
  // Undefined where the customer says what every customer says.
  said({ stage, index, customer }: Shift) {
    const { items, misses } = customer;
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
    return askFor(customer, index, wanted);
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
    return sumReceipt(customer, typed, state);
  },
  // Hapus takes back a tray, not a digit.
  padLabels: (packing: boolean) => (packing ? { del: m.pack_back() } : undefined),
  guide: breadGuide,
  help: breadHelp,
  Blocks: NenekBlocks,
  // What the 3D look draws of the bread: only addresses of pictures, so they are in the base set.
  solidArt: solidBreadArt,
  // Packing (design: BakeryShiftScreen).
  heard,
  holds,
  parcel,
  solve,
  sum: sumOfLine,
};
