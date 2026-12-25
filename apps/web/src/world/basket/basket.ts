// What the minimarket adds to the shift screen. It loads with the world's set.
import { conveyorBelt } from "@laris/art/minimarket-belt";
import type { Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isWaiting } from "../../shift/moments";
import { breadHelp } from "../bread/help";
import { NenekBlocks } from "../bread/NenekBlocks";
import { OrderBubble } from "../order/Bubble";
import { askFor, looksOf, sumOfLine, sumReceipt } from "../order/sums";
import type { OrderParts } from "../set";
import { scannerAt, searching } from "./belt";
import { BeltView } from "./BeltView";
import { nameIn } from "./goods";
import { QueueView } from "./QueueView";
import { lineUp } from "./queues";

// The new faces with words of their own (design: MinimarketShiftScreen).
const WORDS: Partial<Record<Look, typeof m.basket_satpam>> = {
  satpam: m.basket_satpam,
  dino: m.basket_dino,
  lari: m.basket_lari,
  koper: m.basket_koper,
};

export const basket: OrderParts = {
  View: BeltView,
  Bubble: OrderBubble,
  looks: looksOf,
  // The customer names only the bundle. Undefined where they say what every customer says.
  said({ index, customer }: Shift) {
    const [bundle] = customer.items;
    if (!isWaiting(customer) || !bundle) {
      return undefined;
    }
    if (searching(customer) !== undefined) {
      return m.basket_shelf();
    }
    if (customer.misses > 0) {
      return undefined;
    }
    const goods = `${bundle.count} ${nameIn(bundle.kind)}`;
    return WORDS[customer.regular]?.({ goods }) ?? askFor(customer, index, goods);
  },
  receipt: sumReceipt,
  padLabels: () => undefined,
  // The guide of 4-1 is not written yet (#87).
  guide: () => null,
  help: breadHelp,
  Blocks: NenekBlocks,
  sum: sumOfLine,
  scan: "scan",
  queues: { lineUp, View: QueueView },
  belt: {
    // As wide as the widest one: a narrow screen cuts it off at the left.
    drawing: conveyorBelt(scannerAt(true).end),
    end: ({ wide }) => scannerAt(wide).end,
  },
};
