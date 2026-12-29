// The pictures of the branches' belt, rendered in Blender at twice their size on the page. The belt
// and the scanner are the minimarket's.
import type { ItemKind, StageId } from "@laris/game/stages";
import { present } from "../../present";
import nenek from "../../ui/nenek.webp";
import type { BasketArt } from "../basket/art";
import { solidBasketArt } from "../basket/solid-art";
import { belt, scannerPictures } from "../basket/solid-pictures";
import payung from "../deal/pictures/payung.webp";
import tas from "../deal/pictures/tas.webp";
import type { branchGoods } from "./goods";
import bajaj from "./pictures/bajaj.webp";
import bakpia from "./pictures/bakpia.webp";
import batik from "./pictures/batik.webp";
import gelang from "./pictures/gelang.webp";
// The key ring of 6-2 is the horse cart of Yogyakarta, and that of 6-4 is Monas.
import kunci from "./pictures/gantungan-andong.webp";
import monas from "./pictures/gantungan-monas.webp";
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
  bajaj,
};
const byKind: Partial<Record<ItemKind, string>> = pictures;

// Asked for with the set.
export const PICTURES = [
  ...Object.values(pictures),
  ...Object.values(scannerPictures),
  belt,
  nenek,
  kotak,
  monas,
];

const pictureOf = (kind: ItemKind) => present(byKind[kind], `the picture of ${kind}`);

function Picture(props: { src: string; width: number }) {
  // The box of the drawing is 78 x 80.
  return (
    <img
      class="basket-solid-piece"
      src={props.src}
      alt=""
      style={{ width: `${props.width}px`, height: `${(props.width * 80) / 78}px` }}
    />
  );
}

// Of Nenek's rows.
export const BoxPicture = (props: { width: number }) => <Picture src={kotak} width={props.width} />;

// On the belt of a stage: in 6-4 the key ring is another.
export function BranchPiece(props: { kind: ItemKind; width: number; stage: StageId }) {
  const src = () =>
    props.kind === "kunci" && props.stage === "6-4" ? monas : pictureOf(props.kind);
  return <Picture src={src()} width={props.width} />;
}

export const branchArt: BasketArt = {
  ...solidBasketArt,
  Piece: (props) => <Picture src={pictureOf(props.kind)} width={props.width} />,
};
