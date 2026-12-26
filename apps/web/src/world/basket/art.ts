// What a look draws of the belt, the scanner and the shelf. The views place, name and animate them.
import type { ItemKind } from "@laris/game/stages";
import type { Element } from "solid-js";
import { present } from "../../present";
import type { OrderArt } from "../set";

export type BasketArt = {
  readonly Piece: (props: { kind: ItemKind; width: number }) => Element;
  // The clear wrap of a bundle: `width` and `height` are of its pieces together.
  readonly Wrap: (props: { width: number; height: number }) => Element;
  // Without its number. "right": it has a price. "none": the computer has none.
  readonly Scanner: (props: { state: "right" | "none" | "idle" }) => Element;
  readonly Nenek: () => Element;
  // Cut off at the left, its rounded end at `end`. Absent: the belt is on the canvas.
  readonly Belt?: (props: { end: number }) => Element;
};

export const basketArt = (art: OrderArt): BasketArt =>
  present("Scanner" in art ? art : undefined, "the pictures of the basket");
