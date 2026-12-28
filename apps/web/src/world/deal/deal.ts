// What the hypermarket adds to the shift screen. It loads with the world's set.
import { isBig } from "@laris/game/deals";
import { currentLine } from "@laris/game/customer";
import type { Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import type { OrderParts } from "../set";
import { dealArt } from "./art";
import { dealCues } from "./cues";
import { DealBlocks } from "./DealBlocks";
import { DealView } from "./DealView";
import { nameIn } from "./goods";
import { dealGuide } from "./guide";
import { dealHelp } from "./help";
import { DealBubble } from "./Rush";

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
  Bubble: DealBubble,
  looks: looksOf,
  // The customer names the discounted item, and Bang Kuat the big one. Undefined where they say what
  // every customer says.
  said({ index, customer }: Shift) {
    const [first] = customer.items;
    // The only sum whose answer is not money, so a wrong one asks for the pieces again.
    if (isWaiting(customer) && customer.misses > 0 && currentLine(customer).op === "free") {
      return m.deal_again();
    }
    if (!isWaiting(customer) || customer.misses > 0 || !first) {
      return undefined;
    }
    const big = customer.regular === "kuat" && customer.items.find(({ kind }) => isBig(kind));
    const { kind, count = 1 } = big || first;
    // Never a line break between the number and its goods.
    const goods = `${count}\u00A0${nameIn(kind)}`;
    // One of anything is not said twice by the twins.
    const own = customer.regular === "kembar" && count === 1 ? undefined : WORDS[customer.regular];
    return own?.({ goods, count }) ?? askFor(customer, index, goods);
  },
  receipt: sumReceipt,
  padLabels: () => undefined,
  guide: dealGuide,
  help: dealHelp,
  Blocks: DealBlocks,
  sum: sumOfLine,
  scan: "scan",
  cues: dealCues,
  solidArt: dealArt,
};
