// The real 3D shift scene of stage 1-4 (five items, two waiting, the most there is to draw), with
// a shift that plays itself, and the 2-minute phone test.
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import { expire, isOver, start } from "@laris/game/shift";
import type { Seat, Shift } from "@laris/game/shift";
import { hit } from "@laris/renderer/hit";
import { createToGame } from "@laris/renderer/to-game";
import { createSignal, onSettled } from "solid-js";
import { present } from "../../present";
import { SMALLEST, targetsOf } from "../../shift/layout";
import { isStocked, observe } from "../../shift/moments";
import type { Moments } from "../../shift/moments";
import { loadSolid } from "../../shift3d/solid";
import { setFor } from "../../world/load";
import { createPhoneTest } from "../renderer/phone-test";

const STAGE = "1-4";
const set = present(setFor(STAGE), "the set of World 1");
// The page draws at once, so the scene is loaded before it.
const view = await loadSolid();

// How long the shift that plays itself waits before each thing it does, in ms.
const TAP_MS = 500;
const PAY_MS = 2000;
// After the last customer, until the shift starts again.
const AGAIN_MS = 5000;

function createScript() {
  const options = { players: "solo", timer: false, patient: false, guided: false } as const;
  let shift: Shift;
  let moments: Moments;
  let since = 0;
  const restart = (now: number) => {
    shift = start(STAGE, options, 42, now);
    moments = { pressed: new Map(), arrivedAt: now };
    since = now;
  };
  const to = (next: Shift, now: number) => {
    observe(moments, shift, next, now);
    shift = next;
  };
  const act = (seat: Seat, action: Action, now: number) => {
    const result = apply(shift, seat, action, now);
    if (result.ok) {
      to(result.value.shift, now);
      since = now;
    }
  };
  const reveal = (item: number, now: number) => {
    if (shift.customer.phase === "asking" && isStocked(moments, now)) {
      moments.pressed.set(item, now + 120);
      act("items", { kind: "reveal", item }, now);
    }
  };
  const step = (now: number) => {
    if (isOver(shift)) {
      if (now - since >= AGAIN_MS) {
        restart(now);
      }
      return;
    }
    to(expire(shift, now).shift, now);
    const { phase, items } = shift.customer;
    if (phase === "asking" && isStocked(moments, now) && now - since >= TAP_MS) {
      const hidden = items.findIndex((item) => !item.revealed);
      if (hidden >= 0) {
        reveal(hidden, now);
      } else {
        moments.payingAt = now;
        act("money", { kind: "enterTotal", amount: totalOf(items) }, now);
      }
    } else if (phase === "paying" && now - since >= PAY_MS) {
      act("money", { kind: "takeMoney" }, now);
    }
  };
  restart(performance.now());
  return { step, reveal, state: () => ({ shift, moments }) };
}

const UPRIGHT = { top: "0", left: "0", width: "100dvw", height: "100dvh" };
// A quarter turn clockwise about the top left corner, then moved back into the window.
const SIDEWAYS = {
  top: "0",
  left: "100dvw",
  width: "100dvh",
  height: "100dvw",
  "transform-origin": "0 0",
  transform: "rotate(90deg)",
};

// On the test's panel, which covers what the number panel of the game covers.
const CSS = `.panel { background: #0e4b4f; }`;

export default function Warung3dPage() {
  let main!: HTMLElement;
  let canvas!: HTMLCanvasElement;
  const sideways = new URLSearchParams(location.search).get("sideways") === "1";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const [status, setStatus] = createSignal("");
  const [panel, setPanel] = createSignal("30%");
  const test = createPhoneTest({ sideways });

  onSettled(() => {
    const script = createScript();
    const layoutNow = () => view.layoutFor(main.clientWidth, main.clientHeight, 5, 2);
    let layout = layoutNow();
    const screen = view.open(canvas, set, STAGE, layout);
    if (!screen) {
      setStatus("This browser has no WebGL2, so the scene cannot be drawn.");
      return;
    }
    const drawAt = (time: number) => {
      const { shift, moments } = script.state();
      screen.draw(shift, moments, time, reducedMotion.matches);
    };
    const resize = () => {
      layout = layoutNow();
      const width = layout.scene * layout.scale;
      canvas.style.width = `${width}px`;
      setPanel(`${main.clientWidth - width}px`);
      // Resizing cleared the canvas, and this runs after the frame callback, so draw before paint.
      screen.resize(layout);
      drawAt(performance.now());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(main);

    const onPointerDown = (event: PointerEvent) => {
      const size = { width: canvas.clientWidth, height: canvas.clientHeight };
      const toGame = createToGame(size, sideways, {
        width: layout.scene,
        height: layout.view.height,
      });
      const { x, y } = toGame(event.clientX, event.clientY);
      const item = hit(targetsOf(layout, set).items, x, y, SMALLEST / layout.scale);
      if (item >= 0) {
        script.reveal(item, performance.now());
      }
    };
    canvas.addEventListener("pointerdown", onPointerDown);

    const endTest = test.watch(canvas);
    let frames = 0;
    let since = performance.now();
    const frame = (time: number) => {
      request = requestAnimationFrame(frame);
      script.step(time);
      drawAt(time);
      test.frame(time, reducedMotion.matches);
      frames++;
      if (time - since >= 500) {
        setStatus(`${Math.round((frames * 1000) / (time - since))} fps`);
        frames = 0;
        since = time;
      }
    };
    let request = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(request);
      endTest();
      observer.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      screen.dispose();
    };
  });

  return (
    <main
      ref={(element) => (main = element)}
      style={{ position: "fixed", ...(sideways ? SIDEWAYS : UPRIGHT) }}
    >
      <canvas
        ref={(element) => (canvas = element)}
        style={{ display: "block", height: "100%", "touch-action": "none" }}
      />
      <test.Panel width={panel()}>{null}</test.Panel>
      <style>{CSS}</style>
      <output
        style={{
          position: "absolute",
          top: "8px",
          left: "8px",
          padding: "2px 6px",
          background: "#12363a",
          color: "#ffffff",
          font: "14px monospace",
          "font-variant-numeric": "tabular-nums",
          "pointer-events": "none",
        }}
      >
        {status()}
      </output>
    </main>
  );
}
