// Nenek's third help with change: count up from the total to the money (design: ChangeBlocks).
import { For, Repeat, Show } from "solid-js";
import { m } from "../../paraglide/messages.js";
import type { Help } from "../../shift/help";
import { Cash } from "./ChangeView";
import { piecesFor } from "./help";

// Small on a small phone. In 3D it goes over the heads, so it is low: the money is beside the blocks.
type Room = "full" | "small" | "low";

function Count(props: { total: number; paid: number; room: Room }) {
  const pieces = () => piecesFor(props.paid - props.total);
  return (
    <div class={`lm change-count change-count-${props.room}`}>
      <div class="change-count-rows">
        <Repeat count={props.paid / 10}>
          {(row) => (
            <div class="change-count-row" aria-hidden="true">
              <Repeat count={10}>
                {(i) => (
                  <span
                    class="change-count-block"
                    style={{ background: `var(--block-${row * 10 + i < props.total ? 1 : 2})` }}
                  />
                )}
              </Repeat>
            </div>
          )}
        </Repeat>
      </div>
      <div class="lm-blocks-text change-count-text">
        {m.change_sum({ total: props.total, change: props.paid - props.total })}
        {props.room === "small" ? "\n" : " "}
        {m.change_give({ paid: props.paid })}
      </div>
      <div class="change-count-money">
        {/* The coins are pictures. A child who only listens needs the numbers. */}
        <span class="lm-heard">{pieces().join(", ")}</span>
        <For each={pieces()}>{(piece) => <Cash value={piece} width={piece >= 10 ? 50 : 28} />}</For>
      </div>
    </div>
  );
}

/** Nothing until the third help with change. */
export function ChangeBlocks(props: { help: Help; room: Room }) {
  return (
    <Show when={props.help.kind === "count" ? props.help : null}>
      {(sum) => <Count total={sum().total} paid={sum().paid} room={props.room} />}
    </Show>
  );
}
