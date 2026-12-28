// The only portrait screen, as TurnPhoneScreen of the mockup. A computer has nothing to turn, so there
// it asks for a wider window.
import { createSignal, createUniqueId, onSettled } from "solid-js";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { Layers } from "../ui/layers";
import { turnLayers } from "./art";
import { enterLandscape } from "./enter-landscape";
import { blocked, drawSideways } from "./portrait";
import "./turn.css";

// The page's active element is an HTML or SVG one, and both take the focus.
const takesFocus = (element: Element | null): element is HTMLElement =>
  element !== null && "focus" in element;

const play = () =>
  void enterLandscape().then((locked) => {
    if (!locked) {
      drawSideways();
    }
  });

// A modal dialog, so that it lies over an open dialog too, and nothing under it can be reached.
export function TurnPhoneScreen() {
  const press = tapGuard();
  // A phone or a tablet: the size alone looks the same as a narrow window.
  const finger = matchMedia("(pointer: coarse)").matches;
  const signId = createUniqueId();
  // The box inside the safe areas, in CSS pixels.
  const [box, setBox] = createSignal({ width: innerWidth, height: innerHeight });
  let dialog!: HTMLDialogElement;
  let fit!: HTMLDivElement;

  onSettled(() => {
    let before: HTMLElement | null = null;
    // After the screen under it took the focus: WebKit drops the focus when that happens later.
    queueMicrotask(() => {
      if (!dialog.isConnected) {
        return;
      }
      before = takesFocus(document.activeElement) ? document.activeElement : null;
      dialog.showModal();
    });
    let frame = 0;
    // A frame later, or WebKit reports a ResizeObserver loop when the page loads upright.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (fit.clientWidth) {
          setBox({ width: fit.clientWidth, height: fit.clientHeight });
        }
      });
    });
    observer.observe(fit);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      // Removed, not closed: a `close` would count as a tap in App. So the focus is put back here.
      // A screen that came up meanwhile could not take it, so it gets it now.
      queueMicrotask(() => {
        const kept = before?.isConnected && before !== document.body;
        const target = kept ? before : document.querySelector<HTMLElement>('[tabindex="-1"]');
        target?.focus({ preventScroll: true });
      });
    };
  });

  const view = () => {
    const { width, height } = box();
    const tall = height > 740;
    // 1 at the two approved portrait sizes.
    const scale = Math.min(width / (tall ? 390 : 360), height / (tall ? 741 : 640));
    return { tall, scale, width: width / scale, height: height / scale };
  };

  return (
    <dialog
      ref={(element) => (dialog = element)}
      class="turn"
      aria-labelledby={signId}
      // The browser may close it on Escape or Android Back all the same, so it opens again.
      onKeyDown={(event) => event.key === "Escape" && event.preventDefault()}
      onCancel={(event) => event.preventDefault()}
      onClose={() => blocked() && dialog.showModal()}
    >
      <div class="turn-fit" ref={(element) => (fit = element)}>
        <div
          class={["lm turn-view", { "turn-tall": view().tall }]}
          style={{
            width: `${view().width}px`,
            height: `${view().height}px`,
            transform: `scale(${view().scale})`,
          }}
        >
          <Layers layers={turnLayers(view().width, view().height, view().tall, finger)} />
          <div class="turn-sign lm-swing">
            <span class="turn-rope" />
            <span class="turn-rope" />
            <h1 id={signId}>{finger ? m.turn_phone() : m.widen_window()}</h1>
          </div>
          {finger && (
            <div class="turn-play">
              <Button big onClick={press(play)}>
                {m.play()}
              </Button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
