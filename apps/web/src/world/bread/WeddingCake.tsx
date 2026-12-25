// The cake of the wedding stage, one tier for each customer served (design: WeddingCake).
import { cake1, cake2, cake3, cakeGap1, cakeGap2, cakeGap3 } from "@laris/art/bakery-cake";
import { cakeStand, cakeTop } from "@laris/art/bakery-cake";
import { For, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";

const TIERS = [
  [cake1, cakeGap1],
  [cake2, cakeGap2],
  [cake3, cakeGap3],
] as const;

export function WeddingCake(props: { served: number; layout: Layout; hidden: boolean }) {
  const tiers = () => Math.min(TIERS.length, props.served);
  return (
    <>
      {/* Hidden, not removed, so that the tiers do not drop again. */}
      <div
        class="lm-abs bread-cake"
        style={{
          left: `${props.layout.wide ? 318 : 212}px`,
          bottom: `${139 + props.layout.counter}px`,
          width: `${props.layout.wide ? 104 : 84}px`,
          visibility: props.hidden ? "hidden" : undefined,
        }}
      >
        <Art drawings={[cakeStand]} />
        <For each={TIERS}>
          {([tier, gap], i) => (
            <Show when={tiers() > i()} fallback={<Art drawings={[gap]} />}>
              <Art drawings={[tier]} class="lm-tier" />
            </Show>
          )}
        </For>
        <Show when={tiers() === TIERS.length}>
          <Art drawings={[cakeTop]} class="lm-tier" />
        </Show>
      </div>
      {/* Polite, so it waits for what the customer says. */}
      <p class="lm-heard" aria-live="polite">
        {m.cake_label({ tiers: tiers() })}
      </p>
    </>
  );
}
