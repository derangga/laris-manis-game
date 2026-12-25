import { Repeat } from "solid-js";
import { m } from "../../paraglide/messages.js";
import "./order.css";

// The small dots of an order with more than one sum, `at` done.
export const dots = (at: number, of: number) => (
  <span class="pack-dots" role="img" aria-label={m.receipt_part({ at: Math.min(at + 1, of), of })}>
    <Repeat count={of}>
      {(i) => <span class={{ "pack-dot-done": i < at, "pack-dot-now": i === at }} />}
    </Repeat>
  </span>
);
