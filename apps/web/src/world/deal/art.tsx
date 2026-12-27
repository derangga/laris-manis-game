// The pictures of the hypermarket's belt, rendered in Blender at twice their size on the page. The
// belt, the scanner and the wrap are the minimarket's.
import type { ItemKind } from "@laris/game/stages";
import { present } from "../../present";
import nenek from "../../ui/nenek.webp";
import type { BasketArt } from "../basket/art";
import { solidBasketArt } from "../basket/solid-art";
import { belt, goodsPictures, scannerPictures, wrap } from "../basket/solid-pictures";
import type { dealGoods } from "./goods";
import bola from "./pictures/bola.webp";
import buku from "./pictures/buku.webp";
import kaus from "./pictures/kaus.webp";
import kauskaki from "./pictures/kauskaki.webp";
import kipas from "./pictures/kipas.webp";
import payung from "./pictures/payung.webp";
import penanak from "./pictures/penanak.webp";
import tas from "./pictures/tas.webp";

const { sampo, deterjen, minyak, beras } = goodsPictures;
const pictures: Record<keyof typeof dealGoods, string> = {
  kauskaki,
  buku,
  kaus,
  bola,
  payung,
  tas,
  kipas,
  penanak,
  sampo,
  deterjen,
  minyak,
  beras,
};
const byKind: Partial<Record<ItemKind, string>> = pictures;

// Asked for with the set.
export const PICTURES = [
  ...Object.values(pictures),
  ...Object.values(scannerPictures),
  belt,
  wrap,
  nenek,
];

export const dealArt: BasketArt = {
  ...solidBasketArt,
  // The box of the drawing is 78 x 80.
  Piece: (props) => (
    <img
      class="basket-solid-piece"
      src={present(byKind[props.kind], `the picture of ${props.kind}`)}
      alt=""
      style={{ width: `${props.width}px`, height: `${(props.width * 80) / 78}px` }}
    />
  ),
};
