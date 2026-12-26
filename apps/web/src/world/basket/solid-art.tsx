// The belt, the scanner and the shelf of the 3D look, as small pictures of the village.
import type { ItemKind } from "@laris/game/stages";
import { present } from "../../present";
import { Nenek } from "../../ui/Nenek";
import nenek from "../../ui/nenek.webp";
import type { BasketArt } from "./art";
import { belt, goodsPictures, scannerPictures, wrap } from "./solid-pictures";

const byKind: Partial<Record<ItemKind, string>> = goodsPictures;

// What the page shows of the 3D look, asked for with the set. Nenek is at the choice and the shelf.
export const PICTURES = [
  ...Object.values(goodsPictures),
  ...Object.values(scannerPictures),
  belt,
  wrap,
  nenek,
];

export const solidBasketArt: BasketArt = {
  // The box of the drawing is 78 x 80.
  Piece: (props) => (
    <img
      class="basket-solid-piece"
      src={present(byKind[props.kind], `the picture of ${props.kind}`)}
      alt=""
      style={{ width: `${props.width}px`, height: `${(props.width * 80) / 78}px` }}
    />
  ),
  // Where the flat one is: 2px past the pieces on each side, from 0.3 of their height to 3 under.
  Wrap: (props) => (
    <span
      class="lm-abs basket-solid-wrap"
      style={{
        left: "-2px",
        top: `${props.height * 0.3}px`,
        width: `${props.width + 4}px`,
        height: `${props.height * 0.7 + 3}px`,
        "border-image": `url("${wrap}") 32 fill`,
      }}
    />
  ),
  Scanner: (props) => (
    <img class="basket-solid-scanner" src={scannerPictures[props.state]} alt="" />
  ),
  Nenek: () => <Nenek class="basket-solid-nenek" />,
  Belt: (props) => (
    <span class="basket-solid-belt" style={{ width: `${props.end}px` }}>
      <img src={belt} alt="" width="470" height="52" />
    </span>
  ),
};
