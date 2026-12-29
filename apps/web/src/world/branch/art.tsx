// The pictures of the branches' belt, rendered in Blender at twice their size on the page. The belt
// and the scanner are the minimarket's.
import type { ItemKind } from "@laris/game/stages";
import { present } from "../../present";
import nenek from "../../ui/nenek.webp";
import type { BasketArt } from "../basket/art";
import { solidBasketArt } from "../basket/solid-art";
import { belt, scannerPictures } from "../basket/solid-pictures";
import payung from "../deal/pictures/payung.webp";
import tas from "../deal/pictures/tas.webp";
import type { branchGoods } from "./goods";
import bakpia from "./pictures/bakpia.webp";
import batik from "./pictures/batik.webp";
import gelang from "./pictures/gelang.webp";
// The key ring of 6-2 is the horse cart of Yogyakarta.
import kunci from "./pictures/gantungan-andong.webp";
import jaket from "./pictures/jaket.webp";
import kain from "./pictures/kain.webp";
import kotak from "./pictures/kotak.webp";
import syal from "./pictures/syal.webp";

const pictures: Record<keyof typeof branchGoods, string> = {
  jaket,
  syal,
  payung,
  tas,
  bakpia,
  kunci,
  batik,
  gelang,
  kain,
};
const byKind: Partial<Record<ItemKind, string>> = pictures;

// Asked for with the set.
export const PICTURES = [
  ...Object.values(pictures),
  ...Object.values(scannerPictures),
  belt,
  nenek,
  kotak,
];

export const branchArt: BasketArt = {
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
