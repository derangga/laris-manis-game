import { For, Repeat, Show } from "solid-js";
import type { Element } from "solid-js";
import { m } from "../paraglide/messages.js";

/** Every price as a row of blocks, to count to the answer. The children are the last line. */
export function AnswerBlocks(props: {
  prices: ReadonlyArray<number>;
  /** Narrower blocks, for a small phone with a price above 6. */
  compact?: boolean;
  children: Element;
}) {
  return (
    <div
      class={[
        "lm lm-blocks",
        {
          "lm-blocks-tight": props.prices.length > 3,
          "lm-blocks-compact": props.compact,
          "lm-blocks-two-digit": Math.max(...props.prices) > 9,
        },
      ]}
    >
      <For each={props.prices}>
        {(price, row) => (
          <div class="lm-block-row">
            {/* The rows look like a sum. A child who only listens needs the word. */}
            <Show when={row() > 0}>
              <span class="lm-heard">{m.blocks_plus()} </span>
            </Show>
            <span class="lm-block-n">{price}</span>
            <Repeat count={price}>
              {() => (
                <span
                  class="lm-block"
                  style={{ background: `var(--block-${(row() % 5) + 1})` }}
                  aria-hidden="true"
                />
              )}
            </Repeat>
          </div>
        )}
      </For>
      <div class="lm-blocks-text">{props.children}</div>
    </div>
  );
}
