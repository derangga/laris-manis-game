// The cake of the wedding stage, one tier for each customer served (design: WeddingCake). It is on the
// canvas, and here it is only said.
import { m } from "../../paraglide/messages.js";

// One for each customer served.
const TIERS = 3;

export function WeddingCake(props: { served: number }) {
  return (
    // Polite, so it waits for what the customer says.
    <p class="lm-heard" aria-live="polite">
      {m.cake_label({ tiers: Math.min(TIERS, props.served) })}
    </p>
  );
}
