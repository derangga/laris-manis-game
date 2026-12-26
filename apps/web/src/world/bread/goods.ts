// The five kinds of bread, each with the short name that a customer says.
import type { ItemKind } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";

export const breadGoods = {
  sus: { name: m.item_sus },
  donat: { name: m.item_donat },
  cokelat: { name: m.item_cokelat },
  tawar: { name: m.item_tawar },
  bolu: { name: m.item_bolu },
};

const byKind: Partial<Record<ItemKind, (typeof breadGoods)["sus"]>> = breadGoods;

export const breadOf = (kind: ItemKind) => present(byKind[kind], `the bread ${kind}`);
