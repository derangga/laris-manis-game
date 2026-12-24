import { m } from "../paraglide/messages.js";

export type ReceiptState = "typing" | "wrong" | "right";

// The torn lower edge of the paper: 52 teeth, 4px each.
const TORN = `M0 0H208${Array.from({ length: 52 }, (_, i) => `L${204 - i * 4} ${i % 2 ? 0 : 6}`).join("")}Z`;

export function Receipt(props: {
  /** null is a price that is not checked yet. */
  prices: ReadonlyArray<number | null>;
  typed?: string;
  state?: ReceiptState;
}) {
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
      <div class={["lm-sum", { "lm-sum-long": props.prices.length > 3 }]}>
        {props.prices.map((price) => price ?? "?").join(" + ")} =
      </div>
      <div class="lm-total">
        <span class="lm-total-label">{m.receipt_total()}</span>
        <span
          class={[
            "lm-answer",
            {
              "lm-answer-right": props.state === "right",
              "lm-answer-wrong": props.state === "wrong",
            },
          ]}
          aria-live="polite"
        >
          {props.typed}
        </span>
      </div>
    </div>
  );
}
