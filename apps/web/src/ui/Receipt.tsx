import { Show } from "solid-js";
import type { Element } from "solid-js";
import { m } from "../paraglide/messages.js";

export type ReceiptState = "typing" | "wrong" | "right";

// The torn lower edge of the paper: 52 teeth, 4px each.
const TORN = `M0 0H208${Array.from({ length: 52 }, (_, i) => `L${204 - i * 4} ${i % 2 ? 0 : 6}`).join("")}Z`;

export function Receipt(props: {
  /** null is a price that is not checked yet. */
  prices: ReadonlyArray<number | null>;
  typed?: string;
  state?: ReceiptState;
  // In place of all of it while change is counted, and for a multiplication.
  change?:
    | {
        sum: Element;
        label: string;
        typed: Element;
        // After the box, where the answer is not money.
        unit?: string | undefined;
        state: ReceiptState;
      }
    | undefined;
}) {
  const shown = () =>
    props.change ?? {
      sum: `${props.prices.map((price) => price ?? "?").join(" + ")} =`,
      label: m.receipt_total(),
      typed: props.typed,
      state: props.state,
    };
  return (
    <div class="lm lm-receipt">
      <svg
        class="lm-receipt-edge"
        viewBox="0 0 208 6"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d={TORN} />
      </svg>
      <div class={["lm-sum", { "lm-sum-long": !props.change && props.prices.length > 3 }]}>
        {shown().sum}
      </div>
      <div class="lm-total">
        <span class="lm-total-label">{shown().label}</span>
        {/* No box where there is nothing to type. */}
        <Show when={shown().typed !== undefined}>
          <span
            class={[
              "lm-answer",
              {
                "lm-answer-right": shown().state === "right",
                "lm-answer-wrong": shown().state === "wrong",
              },
            ]}
            aria-live="polite"
          >
            {shown().typed}
          </span>
        </Show>
        <Show when={props.change?.unit}>
          {(unit) => <span class="lm-total-label">{unit()}</span>}
        </Show>
      </div>
    </div>
  );
}
