// The goods with their drawings, for the flat look.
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
import { present } from "../../present";
import { basketGoods } from "./goods";

export const drawnBasketGoods = {
  apel: { ...basketGoods.apel, drawing: apel },
  susu: { ...basketGoods.susu, drawing: susu },
  biskuit: { ...basketGoods.biskuit, drawing: biskuit },
  tisu: { ...basketGoods.tisu, drawing: tisu },
  sampo: { ...basketGoods.sampo, drawing: sampo },
  deterjen: { ...basketGoods.deterjen, drawing: deterjen },
  minyak: { ...basketGoods.minyak, drawing: minyak },
  beras: { ...basketGoods.beras, drawing: beras },
};

const byKind: Partial<Record<ItemKind, (typeof drawnBasketGoods)["susu"]>> = drawnBasketGoods;

export const drawnBasketOf = (kind: ItemKind) => present(byKind[kind], `the goods ${kind}`);
