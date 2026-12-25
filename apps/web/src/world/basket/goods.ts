// The eight goods of the minimarket.
import {
  apel,
  beras,
  biskuit,
  deterjen,
  minyak,
  sampo,
  susu,
  tisu,
} from "@laris/art/minimarket-goods";
import type { ItemKind } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";

export const basketGoods = {
  apel: { drawing: apel, name: m.item_apel },
  susu: { drawing: susu, name: m.item_susu },
  biskuit: { drawing: biskuit, name: m.item_biskuit },
  tisu: { drawing: tisu, name: m.item_tisu },
  sampo: { drawing: sampo, name: m.item_sampo },
  deterjen: { drawing: deterjen, name: m.item_deterjen },
  minyak: { drawing: minyak, name: m.item_minyak },
  beras: { drawing: beras, name: m.item_beras },
};

const byKind: Partial<Record<ItemKind, (typeof basketGoods)["susu"]>> = basketGoods;

export const basketOf = (kind: ItemKind) => present(byKind[kind], `the goods ${kind}`);
// As said inside a sentence.
export const nameIn = (kind: ItemKind) => basketOf(kind).name().toLowerCase();
