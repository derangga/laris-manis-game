// What only two queues need over the scene: the choice, the bars beside an order, the note of one
// who gives up, what a screen reader hears of them, and Nenek's words at the first choice of 4-3.
import { customerAt } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { createEffect, For, onSettled, Show, untrack } from "solid-js";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import { patienceLevel } from "../../ui/patience";
import { PatienceBar } from "../../ui/PatienceBar";
import { NAMES } from "../order/names";
import type { OrderArt } from "../set";
import { basketArt } from "./art";
import { basketGuide } from "./guide";
import { QUEUES, SIDES, spotOf } from "./queues";
import type { Line } from "./queues";

const SIDE_SAID = [m.queue_left, m.queue_right];
// In a few steps, never a number that changes all the time.
const PATIENCE_SAID = { good: m.queue_good, mid: m.queue_mid, low: m.queue_low };

type Now = {
  readonly shift: Shift;
  readonly hud: {
    readonly stocked: boolean;
    readonly queues?: ReturnType<Line["hud"]> | undefined;
  };
};

const nameOf = ({ stage, seed }: Shift, index: number) =>
  NAMES[customerAt(stage, seed, index).regular]();

// The whole person is the button. Each stays the same element while others step up.
function Choice(props: { now: Now; layout: Layout; onPick: (queue: 0 | 1) => void }) {
  let group!: HTMLDivElement;
  onSettled(() => {
    // Later, or the screen takes the focus back as the shift starts.
    queueMicrotask(() => group.querySelector("button")?.focus({ preventScroll: true }));
  });
  const label = (queue: 0 | 1, index: number) => {
    const side = SIDE_SAID[queue]?.() ?? "";
    // Not the next one while the one who gave up still stands there.
    if (props.now.hud.queues?.waits[queue]) {
      return side;
    }
    // No patience with no timer.
    const patience = props.now.hud.queues?.levels[queue] ?? null;
    return [side, nameOf(props.now.shift, index)]
      .concat(patience === null ? [] : [PATIENCE_SAID[patienceLevel(patience)]()])
      .join(", ");
  };
  // Over the whole person: the art's box is 160 x 200, and hats, ponytails and suitcases reach
  // up to 36 past it. Halfway between the two, one button ends and the other begins.
  const box = (queue: 0 | 1) => {
    const { front, feet, scene, sides } = props.layout;
    const placed = sides?.picks[queue];
    if (placed) {
      const { x, y, width, height } = placed;
      return { left: `${x}px`, top: `${y}px`, width: `${width}px`, height: `${height}px` };
    }
    const { x } = spotOf(props.layout, SIDES[queue]);
    const middle = (feet.x + spotOf(props.layout, "right").x) / 2;
    const half = (front * 1.45) / 2;
    const left = Math.max(x - half, queue === 0 ? 0 : middle);
    const right = Math.min(x + half, queue === 0 ? middle : scene);
    return {
      left: `${left}px`,
      top: `${feet.y - (front * 236) / 160}px`,
      width: `${right - left}px`,
      height: `${(front * 257) / 160}px`,
    };
  };
  return (
    <div ref={(element) => (group = element)}>
      <For each={QUEUES}>
        {(queue) => (
          <Show when={props.now.shift.queues?.fronts[queue]}>
            {(front) => (
              <button
                type="button"
                class="lm lm-abs lm-pick"
                style={box(queue)}
                aria-label={label(queue, front().index)}
                onPointerDown={(event) => {
                  if (event.button === 0) {
                    props.onPick(queue);
                  }
                }}
                // A keyboard or a screen reader only clicks, with no count.
                onClick={(event) => {
                  if (event.detail === 0) {
                    props.onPick(queue);
                  }
                }}
              />
            )}
          </Show>
        )}
      </For>
    </div>
  );
}

export function QueueView(props: {
  now: Now;
  layout: Layout;
  art: OrderArt;
  onPick: (queue: 0 | 1) => void;
}) {
  // A screen never changes its look.
  const art = basketArt(untrack(() => props.art));
  // Not once both have gone home.
  const choosing = () =>
    props.now.shift.customer.phase === "choosing" && !!props.now.shift.queues?.fronts.some(Boolean);
  // The focus was on the button that is gone now, so the belt gets it.
  createEffect(
    () => props.now.shift.customer.phase === "asking" && props.now.hud.stocked,
    (ready) => {
      if (ready && document.activeElement?.matches(".shift")) {
        document.querySelector<HTMLElement>(".lm-belt-item")?.focus({ preventScroll: true });
      }
    },
  );
  const bar = (queue: 0 | 1) => {
    const small = !choosing() || !props.layout.wide;
    const { sides, meter } = props.layout;
    const spot = choosing() ? sides?.bars[queue] : sides?.other;
    const x = spot?.x ?? spotOf(props.layout, choosing() ? SIDES[queue] : "other").x;
    return {
      small,
      style: {
        left: `${x - (small ? 72 : 90) / 2}px`,
        top: `${spot?.y ?? meter.y}px`,
        "z-index": "var(--layer-ui)",
      },
    };
  };
  const sorry = () => {
    const { sides, wide, bubble } = props.layout;
    if (sides) {
      const { x, y, width } = sides.sorry;
      return {
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        // Low, so that it ends over the face of who is behind.
        "padding-block": "5px 3px",
        "white-space": "normal",
      } as const;
    }
    // Level with the bubble on a small phone, which it takes the place of.
    return { right: `${wide ? 96 : 40}px`, top: `${bubble.y - (wide ? 28 : 0)}px` };
  };
  // Its tip is 8 from the left of the drawing, and the outline of the note is 3.
  const tail = () => {
    const { sides } = props.layout;
    return sides && { left: `${sides.sorry.tail - 11}px` };
  };
  const front = (queue: 0 | 1) => props.now.shift.queues?.fronts[queue];
  // The screen's own guide bubble waits for a customer at the station, and there is none yet.
  const asked = () => (choosing() ? basketGuide(props.now, props.layout)?.line : undefined);
  return (
    <>
      <For each={QUEUES}>
        {(queue) => (
          <Show when={(props.now.hud.queues?.bars[queue] ?? null) !== null}>
            <div
              class="lm-abs"
              style={bar(queue).style}
              // During the choice the button says it.
              aria-hidden={choosing() ? "true" : undefined}
              role="group"
              aria-label={m.queue_other({
                name: nameOf(props.now.shift, front(queue)?.index ?? 0),
              })}
            >
              <PatienceBar
                value={props.now.hud.queues?.bars[queue] ?? 0}
                small={bar(queue).small}
              />
            </div>
          </Show>
        )}
      </For>
      <Show when={choosing()}>
        <Choice now={props.now} layout={props.layout} onPick={props.onPick} />
      </Show>
      <Show when={props.now.hud.queues?.sorry}>
        <div class="lm lm-abs lm-note" style={sorry()}>
          {m.customer_sorry()}
          <svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true" style={tail()}>
            <path d="M2 0L8 14L18 0" />
            <path d="M1 0H20" />
          </svg>
        </div>
      </Show>
      <Show when={asked()}>
        {(line) => (
          <>
            {/* On the empty counter: beside the two faces there is no room for her. */}
            <div class={["basket-nenek", { "basket-wide": props.layout.wide }]} aria-hidden="true">
              <art.Nenek />
            </div>
            <div class="lm lm-abs lm-note basket-ask" aria-hidden="true">
              {line()}
              <svg viewBox="0 0 22 16" width="22" height="16">
                <path d="M2 0L10 14L18 0" />
                <path d="M1 0H20" />
              </svg>
            </div>
          </>
        )}
      </Show>
      {/* Always there, so a screen reader hears each one. */}
      <p class="lm-heard" aria-live="polite">
        {choosing() ? (asked() ?? m.who_first()) : ""}
      </p>
      <p class="lm-heard" aria-live="polite">
        <For each={props.now.hud.queues?.gone ?? []}>
          {(index) => <span>{m.queue_gone({ name: nameOf(props.now.shift, index) })}</span>}
        </For>
      </p>
    </>
  );
}
