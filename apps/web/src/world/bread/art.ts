// What a look draws of the bread. The views place, name and animate it themselves.
import type { ItemKind } from "@laris/game/stages";
import type { Element } from "solid-js";
import { present } from "../../present";
import type { OrderArt } from "../set";

export type BreadArt = {
  readonly Piece: (props: { kind: ItemKind; width: number }) => Element;
  // Under the loose pieces of a group.
  readonly Plate: (props: { width: number; height: number }) => Element;
  // A full box of ten that is still open.
  readonly OpenBox: (props: { width: number; height: number }) => Element;
  // The packing box. Closed, it is green.
  readonly Box: (props: { width: number; closed: boolean }) => Element;
  readonly Tray: (props: { width: number }) => Element;
};

export const breadArt = (art: OrderArt): BreadArt =>
  present("Tray" in art ? art : undefined, "the pictures of the bread");
