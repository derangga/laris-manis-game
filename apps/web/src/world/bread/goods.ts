// The five kinds of bread, each with the short name that a customer says.
import { bolu, cokelat, donat, sus, tawar } from "@laris/art/bakery-goods";
import type { ItemKind } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";

export const breadGoods = {
  sus: { drawing: sus, name: m.item_sus },
  donat: { drawing: donat, name: m.item_donat },
  cokelat: { drawing: cokelat, name: m.item_cokelat },
  tawar: { drawing: tawar, name: m.item_tawar },
  bolu: { drawing: bolu, name: m.item_bolu },
};

const byKind: Partial<Record<ItemKind, (typeof breadGoods)["sus"]>> = breadGoods;

export const breadOf = (kind: ItemKind) => present(byKind[kind], `the bread ${kind}`);
