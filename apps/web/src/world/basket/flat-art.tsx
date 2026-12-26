// The flat drawings of the belt, the scanner and the shelf. Only the drawings of a world import it.
import { bundleWrap, scannerBody, scannerLight, scannerScreen } from "@laris/art/minimarket-belt";
import { nenek } from "@laris/art/nenek";
import { Art } from "../../art/Art";
import type { BasketArt } from "./art";
import { drawnBasketOf } from "./drawn-goods";

const SCREEN = { right: "answer-right", none: "tag-hidden", idle: "key-soft" } as const;

export const flatBasketArt: BasketArt = {
  Piece: (props) => (
    <Art
      drawings={[drawnBasketOf(props.kind).drawing]}
      class="basket-piece"
      style={{ width: `${props.width}px` }}
    />
  ),
  Wrap: (props) => {
    const wrap = () => bundleWrap(props.width, props.height);
    return (
      <Art
        drawings={[wrap()]}
        class="lm-abs basket-wrap"
        style={{ left: "-2px", top: `${wrap().box[1]}px`, width: `${wrap().box[2]}px` }}
      />
    );
  },
  Scanner: (props) => (
    <Art
      drawings={[
        scannerBody,
        scannerLight(props.state === "right" ? "patience-good" : "red"),
        scannerScreen(SCREEN[props.state]),
      ]}
    />
  ),
  Nenek: () => <Art drawings={[nenek]} />,
};
