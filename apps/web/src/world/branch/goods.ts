// The souvenirs of the branches.
import type { ItemKind } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";

export const branchGoods = {
  jaket: { name: m.item_jaket },
  syal: { name: m.item_syal },
  payung: { name: m.item_payung },
  tas: { name: m.item_tas },
  bakpia: { name: m.item_bakpia },
  kunci: { name: m.item_kunci },
  batik: { name: m.item_batik },
  gelang: { name: m.item_gelang },
  kain: { name: m.item_kain },
  bajaj: { name: m.item_bajaj },
};

const byKind: Partial<Record<ItemKind, (typeof branchGoods)["tas"]>> = branchGoods;

// As said inside a sentence.
export const nameIn = (kind: ItemKind) =>
  present(byKind[kind], `the goods ${kind}`).name().toLowerCase();
