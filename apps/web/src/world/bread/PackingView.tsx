// The box and the trays, before the sums (design: PackingBox, BreadTray).
import { breadTray, packingBox, packingSlots, traySlots } from "@laris/art/bakery-packing";
import { tapHand } from "@laris/art/icons";
import { nextTray, packed } from "@laris/game/bread";
import type { Customer } from "@laris/game/customer";
import { createSignal, For, onCleanup, Repeat, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { PriceTag } from "../../ui/PriceTag";
import { Piece } from "./Piece";
import { breadOf } from "./goods";
import { boxNow } from "./packing";
import "./bread.css";

type Tray = NonNullable<Customer["packing"]>["trays"][number];

// The small dots of an order with more than one sum, `at` done.
export const dots = (at: number, of: number) => (
  <span class="pack-dots" role="img" aria-label={m.receipt_part({ at: Math.min(at + 1, of), of })}>
    <Repeat count={of}>
      {(i) => <span class={{ "pack-dot-done": i < at, "pack-dot-now": i === at }} />}
    </Repeat>
  </span>
);

// A tray that had the focus is gone: the next one, then the bread, then the screen.
function handOn(screen: HTMLElement | null) {
  const next = screen?.querySelector<HTMLElement>(".pack-tray, .lm-group") ?? screen;
  next?.focus({ preventScroll: true });
}

// Toward the box and back. With reduced motion only an outline, for those who do not hear.
function refuse(tray: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const outline = "4px solid var(--ink)";
    tray.animate([{ outline }, { outline }], 700);
    return;
  }
  tray.animate(
    [{ transform: "none" }, { transform: "translateY(-34px)", offset: 0.4 }, { transform: "none" }],
    { duration: 420, easing: "ease-in-out" },
  );
}

function BreadTray(props: { tray: Tray; width: number; onTap: (button: HTMLElement) => void }) {
  const slots = () => traySlots(props.tray.count, props.width);
  return (
    <button
      type="button"
      class="lm pack-tray"
      aria-label={m.pack_tray({
        count: props.tray.count,
        item: breadOf(props.tray.kind).name().toLowerCase(),
      })}
      onPointerDown={(event) => {
        if (event.button === 0) {
          props.onTap(event.currentTarget);
        }
      }}
      // A keyboard or a screen reader only clicks, with no count.
      onClick={(event) => {
        if (event.detail === 0) {
          props.onTap(event.currentTarget);
        }
      }}
    >
      <span class="pack-metal">
        <Art drawings={[breadTray(props.width)]} class="pack-tin" />
        <Repeat count={props.tray.count}>
          {(i) => (
            <span class="lm-abs" style={{ left: `${slots()[i]?.x}px`, top: `${slots()[i]?.y}px` }}>
              <Piece kind={props.tray.kind} width={slots()[i]?.size ?? 0} />
            </span>
          )}
        </Repeat>
      </span>
      <PriceTag price={props.tray.count} small />
    </button>
  );
}

function PackingBox(props: { customer: Customer; closed: boolean; wide: boolean }) {
  const box = () => boxNow(props.customer, props.closed);
  const width = () => (props.wide ? 446 : 280);
  const slots = () => packingSlots(width());
  const label = () => {
    const { number, boxes } = box();
    // One box needs no number.
    if (boxes === 1) {
      return props.closed ? m.pack_box_full_one() : m.pack_box_open_one();
    }
    return (props.closed ? m.pack_box_full : m.pack_box_open)({ number, boxes });
  };
  return (
    <>
      <div
        class={["pack-box", { "pack-box-wide": props.wide }]}
        role="group"
        aria-label={label()}
        style={{ width: `${width()}px` }}
      >
        <Art drawings={[packingBox(width(), props.closed)]} class="pack-art" />
        <Repeat count={box().pieces.length}>
          {(i) => (
            <span
              class="lm-abs lm-coin-in"
              style={{ left: `${slots()[i]?.x}px`, top: `${slots()[i]?.y}px` }}
            >
              <Piece kind={present(box().pieces[i], "a piece")} width={slots()[i]?.size ?? 0} />
            </span>
          )}
        </Repeat>
      </div>
      <p class="lm-heard" aria-live="polite">
        {props.closed ? label() : ""}
      </p>
    </>
  );
}

export function PackingView(props: {
  customer: Customer;
  // The box is full and green.
  closed: boolean;
  wide: boolean;
  onTray: (tray: number) => void;
}) {
  // An object, so that a second tray that does not fit is said too.
  const [refused, setRefused] = createSignal<{ at: number }>();
  const packing = () => present(props.customer.packing, "trays");
  // Five trays leave 75 for each on a small phone.
  const width = () =>
    Math.min(
      props.wide ? 104 : 84,
      Math.floor((props.wide ? 440 : 398) / packing().trays.length) - 4,
    );
  // Nenek's hand, from the third tray that did not fit. #74: the guide of 3-3 points here first.
  const pointed = () =>
    packing().misses >= 3 && packed(props.customer).full < packing().boxes
      ? nextTray(props.customer)
      : undefined;
  let row!: HTMLDivElement;
  const tap = (at: number, button: HTMLElement) => {
    // A green box takes none, so that a quick tap is not a miss.
    if (props.closed) {
      return;
    }
    const screen = button.closest<HTMLElement>(".shift");
    const held = document.activeElement === button;
    const before = packing().misses;
    props.onTray(at);
    const missed = packing().misses > before;
    setRefused(missed ? { at } : undefined);
    if (missed) {
      refuse(button);
    } else if (held && !button.isConnected) {
      handOn(screen);
    }
  };
  // The trays all go at the end of the green second, with time alone.
  onCleanup(() => {
    const screen = row.closest<HTMLElement>(".shift");
    if (row.contains(document.activeElement)) {
      queueMicrotask(() => handOn(screen));
    }
  });
  return (
    <>
      <PackingBox customer={props.customer} closed={props.closed} wide={props.wide} />
      <div
        ref={(element) => (row = element)}
        class={["pack-trays", { "pack-trays-wide": props.wide }]}
      >
        <For each={packing().trays} keyed={false}>
          {(tray, at) => (
            // A used tray leaves its place, so that the others do not move.
            <div class="pack-place" style={{ width: `${width()}px` }}>
              <Show when={!packing().placed.includes(at)}>
                <BreadTray tray={tray()} width={width()} onTap={(button) => tap(at, button)} />
              </Show>
            </div>
          )}
        </For>
      </div>
      <p class="lm-heard" aria-live="polite">
        <Show when={refused()} keyed>
          {(_: { at: number }) => <span>{m.pack_no_room()}</span>}
        </Show>
      </p>
      <Show when={pointed() !== undefined}>
        <span
          class="pack-hand"
          style={{
            left: `${(props.wide ? 22 : 4) + (pointed() ?? 0) * (width() + 4) + width() * 0.6}px`,
          }}
        >
          <Art drawings={[tapHand]} class="lm-point" />
        </span>
      </Show>
    </>
  );
}
