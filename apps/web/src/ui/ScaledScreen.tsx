import type { Element } from "solid-js";
import { createSignal, onSettled } from "solid-js";
import { gameSize } from "../turn/portrait";
import { screenFor } from "./screen";
import type { Screen as Size } from "./screen";
import "./scaled-screen.css";

// A whole screen of DOM and SVG: one of the two approved phones, scaled to fit inside the safe
// areas. The children get its size in design units, and it may change.
export function ScaledScreen(props: { children: (screen: () => Size) => Element }) {
  const size = gameSize();
  const [screen, setScreen] = createSignal(screenFor(size.width, size.height));
  let fit!: HTMLDivElement;

  onSettled(() => {
    const observer = new ResizeObserver(([entry]) => {
      // WebKit can call this before the stylesheet is in, when the box has no size yet.
      if (entry?.contentRect.width) {
        setScreen(screenFor(fit.clientWidth, fit.clientHeight));
      }
    });
    observer.observe(fit);
    return () => observer.disconnect();
  });

  return (
    <div class="screen">
      <div class="screen-fit" ref={(element) => (fit = element)}>
        <div
          class="lm screen-view"
          style={{
            width: `${screen().view.width}px`,
            height: `${screen().view.height}px`,
            transform: `scale(${screen().scale})`,
          }}
        >
          {props.children(screen)}
        </div>
      </div>
    </div>
  );
}
