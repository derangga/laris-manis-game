// The twelve goods of the hypermarket. The last four are the minimarket's.
import type { ItemKind } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { basketGoods } from "../basket/goods";

const { sampo, deterjen, minyak, beras } = basketGoods;

export const dealGoods = {
  kauskaki: { name: m.item_kauskaki },
  buku: { name: m.item_buku },
  kaus: { name: m.item_kaus },
  bola: { name: m.item_bola },
  payung: { name: m.item_payung },
  tas: { name: m.item_tas },
  kipas: { name: m.item_kipas },
  penanak: { name: m.item_penanak },
  sampo,
  deterjen,
  minyak,
  beras,
};

const byKind: Partial<Record<ItemKind, (typeof dealGoods)["bola"]>> = dealGoods;

// As said inside a sentence.
export const nameIn = (kind: ItemKind) =>
  present(byKind[kind], `the goods ${kind}`).name().toLowerCase();
