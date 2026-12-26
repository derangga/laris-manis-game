// The cake of the wedding stage, one tier for each customer served (design: WeddingCake).
import type { Element } from "solid-js";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";

// One for each customer served.
const TIERS = 3;

export function WeddingCake(props: {
  served: number;
  layout: Layout;
  hidden: boolean;
  // Draws the cake. Absent: the look has it on the canvas, and here it is only said.
  Tiers?: ((props: { tiers: number }) => Element) | undefined;
}) {
  const tiers = () => Math.min(TIERS, props.served);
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
        {props.Tiers && <props.Tiers tiers={tiers()} />}
      </div>
      {/* Polite, so it waits for what the customer says. */}
      <p class="lm-heard" aria-live="polite">
        {m.cake_label({ tiers: tiers() })}
      </p>
    </>
  );
}
