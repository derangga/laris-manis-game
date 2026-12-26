// The note on the counter, the drawer and the tray (design: MarketShiftScreen).
import { tapHand } from "@laris/art/icons";
import { cash } from "@laris/art/market-cash";
import { DRAWER } from "@laris/game/apply";
import { changeDue } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import type { Money } from "@laris/game/money";
import { For, onSettled, Show } from "solid-js";
import { Art } from "../../art/Art";
import { present } from "../../present";
import { m } from "../../paraglide/messages.js";
import type { Layout, Point } from "../../shift/layout";
import { play } from "../../sound/sound";
import { PaidAmount } from "../../ui/PaidAmount";
import type { ChangeStep } from "../../shift/moments";
import { picked, spread } from "./tray";
import type { Tray } from "./tray";
import { acrossOf } from "./guide";
import { changeHelp, nextPiece } from "./help";
import type { ChangeDrawings } from "./change";
import "./change.css";

// In the receipt's box while the player picks.
export const coins = () => (
  <svg class="change-coins" viewBox="0 0 40 26" width="40" height="26" aria-hidden="true">
    <g stroke="var(--coin-line)" stroke-width="2">
      <circle cx="27" cy="13" r="10.5" fill="var(--coin-silver)" />
      <circle cx="14" cy="13" r="11" fill="var(--smile)" />
    </g>
    <circle cx="14" cy="13" r="6.5" fill="none" stroke="var(--coin-side)" stroke-width="2" />
  </svg>
);

const cashOf = (value: number) => {
  if (value !== 1 && value !== 2 && value !== 5 && value !== 10 && value !== 20) {
    throw new Error(`no coin or note of ${value}`);
  }
  return cash[value];
};

export function Cash(props: { value: number; width: number }) {
  return (
    <Art
      drawings={[cashOf(props.value)]}
      class="change-cash"
      style={{ width: `${props.width}px` }}
    />
  );
}

function MoneyDrawer(props: {
  wide: boolean;
  off: boolean;
  // The piece that Nenek's ring and tap hand point at.
  hint: Money | undefined;
  onPick: (piece: Money) => void;
}) {
  let first: HTMLButtonElement | undefined;
  // The button that took the money is gone, and the focus waits on the screen itself.
  onSettled(() => {
    play("drawer");
    if (document.activeElement?.matches(".shift")) {
      first?.focus({ preventScroll: true });
    }
  });
  return (
    <div
      class="lm change-drawer"
      role="group"
      aria-label={m.drawer_label()}
      style={{ width: `${acrossOf(props.wide).drawer.width}px` }}
    >
      <For each={DRAWER}>
        {(piece) => {
          const width = () => {
            if (piece >= 10) {
              return props.wide ? 82 : 74;
            }
            return props.wide ? 48 : 45;
          };
          return (
            <button
              type="button"
              class={["change-slot", { "change-slot-hint": props.hint === piece }]}
              aria-label={
                props.hint === piece
                  ? m.drawer_take_next({ value: piece })
                  : m.drawer_take({ value: piece })
              }
              disabled={props.off}
              ref={(element) => (first ??= element)}
              // A disabled button still gets pointer events.
              onPointerDown={(event) => {
                if (event.button === 0 && !props.off) {
                  props.onPick(piece);
                }
              }}
              // A tapped slot takes no focus, so a later Enter does not take another.
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                if (event.detail === 0) {
                  props.onPick(piece);
                }
              }}
            >
              <span class="change-money">
                <span class="change-back">
                  <Cash value={piece} width={width()} />
                </span>
                <Cash value={piece} width={width()} />
              </span>
              <Show when={props.hint === piece}>
                <span class="shift-hand change-point">
                  <Art drawings={[tapHand]} class="lm-point" />
                </span>
              </Show>
            </button>
          );
        }}
      </For>
    </div>
  );
}

// The stagger of the coins that leave. The last is gone within 0.35 s, the shortest that the step "give" lasts.
const AFTER_MS = 12;
const LAST_AFTER = 3;

function ChangeTray(props: {
  money: Tray;
  right: boolean;
  width: number;
  // Where the coins go once they are right, from the tray's corner. Absent: they stay.
  to?: Point | undefined;
}) {
  // The pieces, never their sum.
  const label = () => m.tray_label({ pieces: props.money.join(", ") || m.tray_none() });
  return (
    <>
      <div
        class={[
          "lm change-tray",
          { "change-tray-full": props.money.length > 0, "change-tray-right": props.right },
        ]}
        role="group"
        aria-label={label()}
        tabindex={props.right ? "-1" : "0"}
        style={{ width: `${props.width}px` }}
      >
        <Show when={props.money.length === 0}>
          <span class="change-empty">{m.tray_hint()}</span>
        </Show>
        <For each={spread(props.money, props.width)} keyed={false}>
          {(at, i) => (
            <span
              class={["change-piece", { "change-piece-gone": !!props.to }]}
              style={{
                left: `${at().x}px`,
                top: `${at().y}px`,
                ...(props.to && {
                  "--to-x": `${props.to.x - at().x}px`,
                  "--to-y": `${props.to.y - at().y}px`,
                  "--after": `${Math.min(i, LAST_AFTER) * AFTER_MS}ms`,
                }),
              }}
            >
              <Cash value={at().piece} width={at().width} />
            </span>
          )}
        </For>
      </div>
      <p class="lm-heard" aria-live="polite">
        {label()}
      </p>
    </>
  );
}

export function ChangeView(props: {
  now: {
    readonly shift: { readonly customer: Customer };
    readonly tray: Tray;
    readonly hud: { readonly step: ChangeStep | undefined };
  };
  layout: Layout;
  // Absent with `layout.change`: the canvas draws the note and the hand then.
  art: ChangeDrawings["art"] | undefined;
  onPick: (tray: Tray) => void;
}) {
  const step = () => props.now.hud.step;
  const look = () => props.now.shift.customer.regular;
  const paid = () => Number(props.now.shift.customer.payment);
  const tray = () => props.now.tray;
  const wide = () => props.layout.wide;
  const across = () => acrossOf(wide());
  const hint = () => {
    const { customer } = props.now.shift;
    return step() === "open" && changeHelp(customer)?.kind === "count"
      ? nextPiece(changeDue(customer), tray())
      : undefined;
  };
  // Where the customer stands, from the left.
  const left = () => props.layout.feet.x - props.layout.front / 2;
  // Only those who have been drawn with an open hand.
  const drawn = () => present(props.art, "the drawings of change");
  const handOf = () => present(drawn().hands[look()], `the open hand of ${look()}`);
  // A view that draws the note and the open hand itself says where they are.
  const own = () => props.layout.change;
  // The tray's corner is 93 above the bottom, and the tray 54 high (change.css).
  const toHand = () => {
    const at = own();
    return step() === "give" && at
      ? { x: at.hand.x - across().tray.left, y: at.hand.y - (props.layout.view.height - 147) }
      : undefined;
  };
  // The hand of the person box, which is 160 x 200 above the middle of the feet.
  const hand = () => {
    const { box } = handOf();
    const { feet, front } = props.layout;
    const scale = front / 160;
    return {
      left: `${feet.x + (box[0] - 80) * scale}px`,
      top: `${feet.y + (box[1] - 200) * scale}px`,
      width: `${box[2] * scale}px`,
    };
  };
  return (
    <>
      <Show when={step() === "take" && !own()}>
        <div
          class="change-note"
          style={{
            left: `${wide() ? left() + props.layout.front + 34 : 108}px`,
            gap: `${wide() ? 14 : 8}px`,
          }}
        >
          <span class="change-slide" role="img" aria-label={m.cash_label({ value: paid() })}>
            <Art
              drawings={[present(drawn().notes[paid()], `a note of ${paid()}`)]}
              class="change-cash"
              style={{ width: `${wide() ? 88 : 80}px` }}
            />
          </span>
          <PaidAmount amount={paid()} />
        </div>
      </Show>
      <Show when={step() === "take" && own()}>
        {(at) => (
          <div
            class="change-amount"
            style={{ left: `${at().amount.x}px`, top: `${at().amount.y}px` }}
          >
            {/* The note is on the canvas. A screen reader still hears it. */}
            <span class="lm-heard" role="img" aria-label={m.cash_label({ value: paid() })} />
            <PaidAmount amount={paid()} />
          </div>
        )}
      </Show>
      <Show when={step() === "open" || step() === "give"}>
        <div class="change-on-tray" style={{ left: `${across().tray.left}px` }}>
          <ChangeTray
            money={tray()}
            right={step() === "give"}
            width={across().tray.width}
            to={toHand()}
          />
        </div>
        <div class="change-in" style={{ left: `${across().drawer.left}px` }}>
          <MoneyDrawer
            wide={wide()}
            off={step() === "give"}
            hint={hint()}
            onPick={(piece) => {
              const more = picked(tray(), piece);
              if (more !== tray()) {
                play("coin", piece);
              }
              props.onPick(more);
            }}
          />
        </div>
      </Show>
      <Show when={step() === "give" && !own()}>
        <Art drawings={[handOf()]} class="change-hand" style={hand()} />
      </Show>
    </>
  );
}
