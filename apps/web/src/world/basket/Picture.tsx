import type { ItemKind } from "@laris/game/stages";
import { Art } from "../../art/Art";
import { basketOf } from "./goods";

export function Picture(props: { kind: ItemKind; width: number }) {
  return (
    <Art
      drawings={[basketOf(props.kind).drawing]}
      class="basket-piece"
      style={{ width: `${props.width}px` }}
    />
  );
}
