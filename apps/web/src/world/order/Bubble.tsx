// What a customer of a later world says, and the name of a new one.
import type { Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { Show } from "solid-js";
import type { Element } from "solid-js";
import { present } from "../../present";
import type { Layout } from "../../shift/layout";
import { isWaiting } from "../../shift/moments";
import { SpeechBubble } from "../../ui/SpeechBubble";
import { NAMES } from "./names";
import "./order.css";

// Heads and hats that reach further right, and by how much on a wide and a small phone.
const BRIM = [10, 5] as const;
const HAT = [20, 8] as const;
const BRIMS: Partial<Record<Look, readonly [number, number]>> = {
  kid: BRIM,
  kakek: BRIM,
  adik: BRIM,
  tante: BRIM,
  pos: BRIM,
  kribo: BRIM,
  dino: BRIM,
  lari: HAT,
  pantai: HAT,
};

export function OrderBubble(props: { shift: Shift; layout: Layout; children: Element }) {
  const look = () => props.shift.customer.regular;
  const brim = () => BRIMS[look()]?.[props.layout.wide ? 0 : 1] ?? 0;
  // Only while the new customer of the stage asks, before a wrong answer.
  const name = () => {
    const { stage, customer } = props.shift;
    const { first }: Stage = STAGES[stage];
    const asks = isWaiting(customer) && !customer.misses && !customer.worstMisses;
    return asks && first?.includes(look()) ? NAMES[look()]() : undefined;
  };
  const left = () => props.layout.bubble.x + brim();
  const sign = () => {
    const { right, bottom } = present(props.layout.name, "the place of a name sign");
    // Counted from the bottom of the bubble's box, where that is over the heads.
    return { right: `${right}px`, bottom: `${bottom - (props.layout.bubble.bottom ?? 0)}px` };
  };
  return (
    <>
      <Show when={name()}>
        {(shown) => (
          <div class="lm lm-abs lm-name lm-pop" style={sign()}>
            {shown()}
          </div>
        )}
      </Show>
      <div
        class="lm-abs order-says"
        style={{ left: `${left()}px`, top: `${props.layout.bubble.y}px` }}
      >
        <SpeechBubble maxWidth={props.layout.bubble.maxWidth - (props.layout.wide ? 0 : brim())}>
          {props.children}
        </SpeechBubble>
      </div>
    </>
  );
}
