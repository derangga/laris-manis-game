// The eight goods of the minimarket.
import type { ItemKind } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";

export const basketGoods = {
  apel: { name: m.item_apel },
  susu: { name: m.item_susu },
  biskuit: { name: m.item_biskuit },
  tisu: { name: m.item_tisu },
  sampo: { name: m.item_sampo },
  deterjen: { name: m.item_deterjen },
  minyak: { name: m.item_minyak },
  beras: { name: m.item_beras },
};

const byKind: Partial<Record<ItemKind, (typeof basketGoods)["susu"]>> = basketGoods;

export const basketOf = (kind: ItemKind) => present(byKind[kind], `the goods ${kind}`);
// As said inside a sentence.
export const nameIn = (kind: ItemKind) => basketOf(kind).name().toLowerCase();
