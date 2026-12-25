// One piece of bread, as wide as asked.
import type { Customer } from "@laris/game/customer";
import { Art } from "../../art/Art";
import { breadOf } from "./goods";

export function Piece(props: { kind: Customer["items"][number]["kind"]; width: number }) {
  return (
    <Art
      drawings={[breadOf(props.kind).drawing]}
      class="bread-piece"
      style={{ width: `${props.width}px` }}
    />
  );
}
