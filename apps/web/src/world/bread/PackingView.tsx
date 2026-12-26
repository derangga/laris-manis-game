// The box and the trays, before the sums (design: PackingBox, BreadTray).
import { packingSlots, traySlots } from "@laris/art/bakery-slots";
import { tapHand } from "@laris/art/icons";
import { nextTray, packed } from "@laris/game/bread";
import type { Customer } from "@laris/game/customer";
import { createSignal, For, onCleanup, Repeat, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { PriceTag } from "../../ui/PriceTag";
import type { BreadArt } from "./art";
import { breadOf } from "./goods";
import { boxAcross, boxNow, trayRow } from "./packing";
import "./bread.css";

type Tray = NonNullable<Customer["packing"]>["trays"][number];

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

function BreadTray(props: {
  art: BreadArt;
  tray: Tray;
  width: number;
  onTap: (button: HTMLElement) => void;
}) {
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
        <props.art.Tray width={props.width} />
        <Repeat count={props.tray.count}>
          {(i) => (
            <span class="lm-abs" style={{ left: `${slots()[i]?.x}px`, top: `${slots()[i]?.y}px` }}>
              <props.art.Piece kind={props.tray.kind} width={slots()[i]?.size ?? 0} />
            </span>
          )}
        </Repeat>
      </span>
      <PriceTag price={props.tray.count} small />
    </button>
  );
}

function PackingBox(props: { art: BreadArt; customer: Customer; closed: boolean; wide: boolean }) {
  const box = () => boxNow(props.customer, props.closed);
  const width = () => boxAcross(props.wide).width;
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
        <props.art.Box width={width()} closed={props.closed} />
        <Repeat count={box().pieces.length}>
          {(i) => (
            <span
              class="lm-abs lm-coin-in"
              style={{ left: `${slots()[i]?.x}px`, top: `${slots()[i]?.y}px` }}
            >
              <props.art.Piece
                kind={present(box().pieces[i], "a piece")}
                width={slots()[i]?.size ?? 0}
              />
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
  art: BreadArt;
  customer: Customer;
  // The box is full and green.
  closed: boolean;
  wide: boolean;
  onTray: (tray: number) => void;
}) {
  // An object, so that a second tray that does not fit is said too.
  const [refused, setRefused] = createSignal<{ at: number }>();
  const packing = () => present(props.customer.packing, "trays");
  const row = () => trayRow(packing().trays.length, props.wide);
  const width = () => row().width;
  // Nenek's hand, from the third tray that did not fit.
  const pointed = () =>
    packing().misses >= 3 && packed(props.customer).full < packing().boxes
      ? nextTray(props.customer)
      : undefined;
  let trayBox!: HTMLDivElement;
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
    const screen = trayBox.closest<HTMLElement>(".shift");
    if (trayBox.contains(document.activeElement)) {
      queueMicrotask(() => handOn(screen));
    }
  });
  return (
    <>
      <PackingBox
        art={props.art}
        customer={props.customer}
        closed={props.closed}
        wide={props.wide}
      />
      <div
        ref={(element) => (trayBox = element)}
        class={["pack-trays", { "pack-trays-wide": props.wide }]}
      >
        <For each={packing().trays} keyed={false}>
          {(tray, at) => (
            // A used tray leaves its place, so that the others do not move.
            <div class="pack-place" style={{ width: `${width()}px` }}>
              <Show when={!packing().placed.includes(at)}>
                <BreadTray
                  art={props.art}
                  tray={tray()}
                  width={width()}
                  onTap={(button) => tap(at, button)}
                />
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
            left: `${row().left + (pointed() ?? 0) * (width() + 4) + width() * 0.6}px`,
          }}
        >
          <Art drawings={[tapHand]} class="lm-point" />
        </span>
      </Show>
    </>
  );
}
