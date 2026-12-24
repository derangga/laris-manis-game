import { apply, type Action } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { start, type Seat, type ShiftOptions } from "@laris/game/shift";
import { STAGES, type ItemKind, type StageId } from "@laris/game/stages";
import { hit } from "@laris/renderer/hit";
import { createRenderer } from "@laris/renderer/renderer";
import { createToGame } from "@laris/renderer/to-game";
import { createSignal, flush, For, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { play } from "../sound/sound";
import { NumberPad, type PadKey } from "../ui/NumberPad";
import { PaidAmount } from "../ui/PaidAmount";
import { PauseButton } from "../ui/PauseButton";
import { PriceTag } from "../ui/PriceTag";
import { Receipt } from "../ui/Receipt";
import { SpeechBubble } from "../ui/SpeechBubble";
import { StageSign } from "../ui/StageSign";
import { StatusPill } from "../ui/StatusPill";
import { layoutFor, SMALLEST, type Rect } from "./layout";
import { createScene, GOODBYE_MS, tiles, type Moments } from "./scene";
import "./shift.css";

// The longest total that fits the answer box.
const DIGITS = 3;
// A pressed item stays up this long.
const PRESS_MS = 120;

const NAMES = {
  egg: m.item_egg,
  noodles: m.item_noodles,
  soap: m.item_soap,
  soySauce: m.item_soy_sauce,
} satisfies Record<ItemKind, () => string>;

const box = ({ x, y, width, height }: Rect) => ({
  left: `${x}px`,
  top: `${y}px`,
  width: `${width}px`,
  height: `${height}px`,
});

// The game loop reads `state`, not the signal: a signal read lags its write.
export function ShiftScreen(props: { stage: StageId; options: ShiftOptions; seed: number }) {
  // Read once: a new shift needs a new screen.
  const { stage, options, seed } = props;
  const initial = {
    shift: start(stage, options, seed, performance.now()),
    typed: "",
    // The customer has walked off.
    gone: false,
  };
  let state = initial;
  const count = initial.shift.customer.items.length;
  const moments: Moments = { pressed: new Map() };

  const [view, setView] = createSignal(initial);
  const [layout, setLayout] = createSignal(layoutFor(innerWidth, innerHeight, count));
  const [blind, setBlind] = createSignal(false);
  let root!: HTMLDivElement;
  let canvas!: HTMLCanvasElement;
  // Draws the current state now. Set once the renderer is there.
  let draw = () => {};

  const update = (changes: Partial<typeof initial>) => {
    state = { ...state, ...changes };
    setView(state);
    // Both the DOM and the canvas show it in this frame.
    flush();
    draw();
  };

  // The one way to the rules. A rejected action changes nothing.
  const act = (seat: Seat, action: Action) => {
    const before = state.shift.customer;
    const now = performance.now();
    const result = apply(state.shift, seat, action, now);
    if (!result.ok) return;
    const { shift } = result.value;
    switch (action.kind) {
      case "reveal":
        moments.pressed.set(action.item, now + PRESS_MS);
        play(before.items[action.item]!.revealed ? "tap" : "price");
        update({ shift });
        break;
      case "enterTotal": {
        const right = shift.customer.phase === "paying";
        if (right) moments.payingAt = now;
        play(right ? "right" : "again");
        update({ shift, typed: right ? state.typed : "" });
        break;
      }
      case "takeMoney":
        moments.takenAt = now;
        play("money");
        update({ shift });
        break;
    }
  };

  const reveal = (item: number) => act("items", { kind: "reveal", item });
  const take = () => act("money", { kind: "takeMoney" });

  const canCheck = (now: typeof initial) =>
    now.shift.customer.phase === "asking" &&
    now.typed !== "" &&
    now.shift.customer.items.every((item) => item.revealed);

  const press = (key: PadKey) => {
    if (key === "ok") {
      if (canCheck(state)) act("money", { kind: "enterTotal", amount: money(Number(state.typed)) });
      return;
    }
    play(key === "del" ? "tap" : "key");
    if (state.shift.customer.phase !== "asking") return;
    const typed =
      key === "del" ? state.typed.slice(0, -1) : (state.typed === "0" ? "" : state.typed) + key;
    if (typed.length <= DIGITS) update({ typed });
  };

  onSettled(() => {
    const renderer = createRenderer(canvas, [tiles]);
    if (!renderer) {
      setBlind(true);
      return;
    }
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: ReturnType<typeof createScene>;
    let toGame: ReturnType<typeof createToGame>;
    const paint = (time: number) =>
      renderer.draw(scene.frame(state.shift, moments, time, reducedMotion.matches));
    draw = () => paint(performance.now());

    const resize = () => {
      const next = layoutFor(root.clientWidth, root.clientHeight, count);
      setLayout(next);
      // Set here, not in the JSX: the renderer measures it now, and flush() is not allowed here.
      canvas.style.width = `${next.scene * next.scale}px`;
      const size = { width: next.scene, height: next.view.height };
      renderer.resize(size.width, size.height);
      scene = createScene(next, state.shift.customer.regular);
      toGame = createToGame(
        { width: canvas.clientWidth, height: canvas.clientHeight },
        false,
        size,
      );
      // Resizing cleared the canvas.
      draw();
    };
    // The padding holds the safe areas, so the content box is what the game may use.
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    resize();

    const onPointerDown = (event: PointerEvent) => {
      // Any finger, so a thumb resting on the screen blocks nothing.
      if (event.button !== 0) return;
      const corner = canvas.getBoundingClientRect();
      const { x, y } = toGame(event.clientX - corner.left, event.clientY - corner.top);
      const smallest = SMALLEST / layout().scale;
      const { phase } = state.shift.customer;
      if (phase === "asking") {
        const item = hit(scene.targets.items, x, y, smallest);
        if (item >= 0) reveal(item);
      } else if (phase === "paying" && hit([scene.targets.money], x, y, smallest) === 0) {
        take();
      }
    };
    root.addEventListener("pointerdown", onPointerDown);

    let request = requestAnimationFrame(function frame(time) {
      request = requestAnimationFrame(frame);
      const { takenAt = Infinity } = moments;
      if (!state.gone && time - takenAt >= GOODBYE_MS) update({ gone: true });
      paint(time);
    });

    return () => {
      cancelAnimationFrame(request);
      root.removeEventListener("pointerdown", onPointerDown);
      observer.disconnect();
      renderer.dispose();
    };
  });

  const customer = () => view().shift.customer;
  const asking = () => customer().phase === "asking";
  const items = () => (asking() ? customer().items : []);
  const total = () => totalOf(customer().items);
  const say = () => {
    const { phase, misses } = customer();
    if (phase === "asking") return misses > 0 ? m.customer_again() : m.customer_hello();
    return phase === "paying" ? m.customer_pay() : m.customer_thanks();
  };
  const bubbleLeft = () => {
    const { wide, bubble } = layout();
    // The cap of the child reaches further right.
    return bubble.x + (customer().regular === "kid" ? (wide ? 8 : 5) : 0);
  };
  // A tap is handled on pointerdown. A keyboard or a screen reader only clicks, with no count.
  const onClick = (action: () => void) => (event: MouseEvent) => {
    if (event.detail === 0) action();
  };

  return (
    <div class="shift" ref={(element) => (root = element)}>
      <div class="shift-fit">
        <canvas ref={(element) => (canvas = element)} />
        <div
          class="lm lm-screen"
          style={{
            width: `${layout().view.width}px`,
            height: `${layout().view.height}px`,
            transform: `scale(${layout().scale})`,
          }}
        >
          <div class="lm-scene">
            <div class="lm-top">
              <PauseButton onClick={() => play("tap")} />
              <StageSign>{m.stage_warung({ stage })}</StageSign>
              <div style={{ flex: "1" }} />
              <StatusPill
                icon="bag"
                label={m.served_label({
                  served: view().shift.served,
                  target: STAGES[stage].target,
                })}
              >
                {view().shift.served}/{STAGES[stage].target}
              </StatusPill>
            </div>
            <Show when={!view().gone}>
              <div
                class="lm-abs"
                style={{
                  left: `${bubbleLeft()}px`,
                  top: `${layout().bubble.y}px`,
                  "z-index": "var(--layer-ui)",
                }}
              >
                <SpeechBubble maxWidth={layout().bubble.maxWidth}>{say()}</SpeechBubble>
              </div>
            </Show>
            <For each={items()} keyed={false}>
              {(item, i) => {
                const name = () => NAMES[item().kind]();
                return (
                  <button
                    type="button"
                    class="lm lm-item"
                    style={box(layout().items[i]!)}
                    aria-label={
                      item().revealed
                        ? m.item_price({ item: name(), price: item().price })
                        : m.item_check({ item: name() })
                    }
                    onClick={onClick(() => reveal(i))}
                  >
                    <PriceTag
                      price={item().revealed ? item().price : null}
                      small={layout().small}
                      pop
                    />
                  </button>
                );
              }}
            </For>
            <Show when={customer().phase === "paying"}>
              <button
                type="button"
                class="shift-money"
                style={box(layout().money)}
                aria-label={m.take_money()}
                onClick={onClick(take)}
              />
            </Show>
            <Show when={customer().phase === "leaving" && !view().gone}>
              <div
                class="lm-abs"
                style={{
                  left: `${layout().amount.x}px`,
                  top: `${layout().amount.y}px`,
                  "z-index": "var(--layer-ui)",
                }}
              >
                <PaidAmount amount={total()} />
              </div>
            </Show>
          </div>
          <div class="lm lm-panel">
            <Receipt
              prices={customer().items.map((item) => (item.revealed ? item.price : null))}
              typed={asking() ? view().typed : String(total())}
              state={
                !asking() ? "right" : customer().misses > 0 && !view().typed ? "wrong" : "typing"
              }
            />
            <NumberPad canCheck={canCheck(view())} onKey={press} />
          </div>
        </div>
      </div>
      <Show when={blind()}>
        <p class="lm shift-problem" role="alert">
          {m.no_graphics()}
        </p>
      </Show>
    </div>
  );
}
