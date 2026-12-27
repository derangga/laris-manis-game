// What the hypermarket adds to the shift screen. It loads with the world's set.
import { isBig } from "@laris/game/deals";
import type { Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import { breadHelp } from "../bread/help";
import { NenekBlocks } from "../bread/NenekBlocks";
import { OrderBubble } from "../order/Bubble";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import type { OrderParts } from "../set";
import { dealArt } from "./art";
import { DealView } from "./DealView";
import { nameIn } from "./goods";

// The new faces with words of their own (design: HypermarketShiftScreen). Om Piyama has none.
// Only the twins say the count again.
const WORDS: Partial<
  Record<Look, (words: { goods: string; count: number }) => ReturnType<typeof m.deal_kupon>>
> = {
  kupon: m.deal_kupon,
  kembar: m.deal_kembar,
  gamer: m.deal_gamer,
  kuat: m.deal_kuat,
};

export const deal: OrderParts = {
  View: DealView,
  Bubble: OrderBubble,
  looks: looksOf,
  // The customer names the discounted item, and Bang Kuat the big one. Undefined where they say what
  // every customer says.
  said({ index, customer }: Shift) {
    const [first] = customer.items;
    if (!isWaiting(customer) || customer.misses > 0 || !first) {
      return undefined;
    }
    const big = customer.regular === "kuat" && customer.items.find(({ kind }) => isBig(kind));
    const { kind, count = 1 } = big || first;
    const goods = `${count} ${nameIn(kind)}`;
    return WORDS[customer.regular]?.({ goods, count }) ?? askFor(customer, index, goods);
  },
  receipt: sumReceipt,
  padLabels: () => undefined,
  // No guide yet, and no help of its own with the discounts.
  guide: () => null,
  help: breadHelp,
  Blocks: NenekBlocks,
  sum: sumOfLine,
  scan: "scan",
  solidArt: dealArt,
};
