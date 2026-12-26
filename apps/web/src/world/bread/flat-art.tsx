// The flat drawings of the bread and of the wedding cake. Only the drawings of a world import it.
import { cake1, cake2, cake3, cakeGap1, cakeGap2, cakeGap3 } from "@laris/art/bakery-cake";
import { cakeStand, cakeTop } from "@laris/art/bakery-cake";
import { breadTray, openBox, packingBox } from "@laris/art/bakery-packing";
import { For, Show } from "solid-js";
import { Art } from "../../art/Art";
import type { BreadArt } from "./art";
import { drawnBreadOf } from "./drawn-goods";

export const flatBreadArt: BreadArt = {
  Piece: (props) => (
    <Art
      drawings={[drawnBreadOf(props.kind).drawing]}
      class="bread-piece"
      style={{ width: `${props.width}px` }}
    />
  ),
  // As wide as its group (bread.css).
  Plate: (props) => <span class="lm-plate" style={{ height: `${props.height}px` }} />,
  OpenBox: (props) => <Art drawings={[openBox(props.width, props.height)]} class="pack-art" />,
  Box: (props) => <Art drawings={[packingBox(props.width, props.closed)]} class="pack-art" />,
  Tray: (props) => <Art drawings={[breadTray(props.width)]} class="pack-tin" />,
};

const TIERS = [
  [cake1, cakeGap1],
  [cake2, cakeGap2],
  [cake3, cakeGap3],
] as const;

// The stand, `tiers` tiers, and the top on a full cake.
export function FlatTiers(props: { tiers: number }) {
  return (
    <>
      <Art drawings={[cakeStand]} />
      <For each={TIERS}>
        {([tier, gap], i) => (
          <Show when={props.tiers > i()} fallback={<Art drawings={[gap]} />}>
            <Art drawings={[tier]} class="lm-tier" />
          </Show>
        )}
      </For>
      <Show when={props.tiers === TIERS.length}>
        <Art drawings={[cakeTop]} class="lm-tier" />
      </Show>
    </>
  );
}
