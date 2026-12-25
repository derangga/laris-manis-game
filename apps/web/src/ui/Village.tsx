// The village behind a screen, on the one canvas that the shift draws on too.
import { createEffect, onSettled, untrack } from "solid-js";
import type { Backdrop, Solid } from "../shift/view";
import type { Screen } from "./screen";
import "./village.css";

export function Village(props: {
  solid: Solid;
  backdrop: Backdrop;
  screen: Screen;
  onFail: () => void;
}) {
  const { solid, backdrop } = untrack(() => ({ solid: props.solid, backdrop: props.backdrop }));
  let open: ReturnType<Solid["openBackdrop"]>;
  onSettled(() => {
    open = solid.openBackdrop(backdrop);
    if (!open) {
      props.onFail();
      return;
    }
    open.resize(untrack(() => props.screen.scale));
    return () => open?.dispose();
  });
  createEffect(
    () => props.screen,
    ({ scale }) => open?.resize(scale),
  );
  return <div class="village">{solid.canvas}</div>;
}
