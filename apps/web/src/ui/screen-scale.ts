import { createSignal, onSettled } from "solid-js";
import { present } from "../present";
import { screenFor } from "./screen";

// The scale of the screen under a dialog, which is drawn outside that screen. Call it in a component.
export function createScreenScale() {
  // The box of the screen under it, inside the safe areas, so both have the same scale.
  const under = present(document.querySelector(".screen-fit"), ".screen-fit");
  const measure = () => screenFor(under.clientWidth, under.clientHeight).scale;
  const [scale, setScale] = createSignal(measure());
  onSettled(() => {
    const observer = new ResizeObserver(() => {
      // Gone when "Keluar" on a map leads to the title: a card left open keeps its size.
      if (under.isConnected) {
        setScale(measure());
      }
    });
    observer.observe(under);
    return () => observer.disconnect();
  });
  return scale;
}
