// The rush of 5-3 on the page (design: Announcement, RushMark): all from the state of the shift.
import { rushMark, speaker } from "@laris/art/hypermarket-marks";
import { rushOf } from "@laris/game/rush";
import type { Shift } from "@laris/game/shift";
import { createMemo, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import { isHelping } from "../../shift/help";
import { isWaiting } from "../../shift/moments";
import { OrderBubble } from "../order/Bubble";
import { announced } from "./cues";
import "./deal.css";

// The width of "Sebentar lagi ramai!" with its speaker.
const ONE_LINE = 230;
// Clear of Nenek's face: the big one is this much left of the middle. A small one has no tail to
// keep room for, and on a wide phone it is right under the top bar.
const CLEAR = 24;
const TAIL = 12;
const UNDER_BAR = 56;

export function Rush(props: { shift: Shift; layout: Layout; stocked: boolean }) {
  const said = createMemo(() => announced(props.shift));
  const big = () => rushOf(props.shift) === "starting";
  // Nenek's bubble has the room then. "soon" was there before she was.
  const shown = () => (big() || !isHelping(props.shift.customer) ? said() : "");
  // The big one over the heads, placed from the patience bar, which the village has beside the
  // chin. The others where the customer's bubble is, which is away meanwhile.
  const place = () => {
    const { wide, meter, scene, bubble } = props.layout;
    if (big()) {
      const width = scene - 2 * CLEAR;
      return { left: "0", width: `${width}px`, top: `${meter.y - (wide ? 147 : 126)}px` };
    }
    return bubble.bottom === undefined
      ? { left: `${bubble.x - TAIL}px`, top: `${Math.min(bubble.y, UNDER_BAR)}px` }
      : { left: `${bubble.x}px`, bottom: `${bubble.bottom}px` };
  };
  // Two lines where one would reach Nenek.
  const broken = () => !props.layout.wide || props.layout.bubble.maxWidth < ONE_LINE;
  const hurried = () => {
    const { customer } = props.shift;
    return customer.rush && isWaiting(customer) && props.stocked;
  };
  return (
    <>
      {/* Always there, so a screen reader hears each announcement once. */}
      <p class="lm-heard" aria-live="polite">
        {said()}
      </p>
      <Show when={shown()} keyed>
        {(text: string) => (
          <div class="deal-announce" style={place()} aria-hidden="true">
            <p class={["lm", { "deal-announce-big": big() }]}>
              <span class="deal-horn">
                <Art drawings={[speaker]} />
              </span>
              <span>{!big() && broken() ? text.replace(" ", "\n") : text}</span>
            </p>
          </div>
        )}
      </Show>
      <Show when={hurried()}>
        <span
          class="deal-hurry"
          role="img"
          aria-label={m.rush_mark()}
          style={{
            // Without a timer there is no bar, and the mark stands where it starts.
            left: `${props.layout.meter.x - (props.shift.clock.kind === "off" ? 0 : 24)}px`,
            top: `${props.layout.meter.y - 1}px`,
          }}
        >
          <Art drawings={[rushMark]} />
        </span>
      </Show>
    </>
  );
}

// The customer says nothing while the speaker does: its words are where theirs would be.
export function DealBubble(props: Parameters<typeof OrderBubble>[0]) {
  return (
    <Show when={announced(props.shift) === ""}>
      <OrderBubble shift={props.shift} layout={props.layout}>
        {props.children}
      </OrderBubble>
    </Show>
  );
}
