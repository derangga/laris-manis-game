// The bread with its drawings, for the flat look.
import { bolu, cokelat, donat, sus, tawar } from "@laris/art/bakery-goods";
import type { ItemKind } from "@laris/game/stages";
import { present } from "../../present";
import { breadGoods } from "./goods";

export const drawnBreadGoods = {
  sus: { ...breadGoods.sus, drawing: sus },
  donat: { ...breadGoods.donat, drawing: donat },
  cokelat: { ...breadGoods.cokelat, drawing: cokelat },
  tawar: { ...breadGoods.tawar, drawing: tawar },
  bolu: { ...breadGoods.bolu, drawing: bolu },
};

const byKind: Partial<Record<ItemKind, (typeof drawnBreadGoods)["sus"]>> = drawnBreadGoods;

export const drawnBreadOf = (kind: ItemKind) => present(byKind[kind], `the bread ${kind}`);
