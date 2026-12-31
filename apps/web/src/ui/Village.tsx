// The village behind a screen, on the one canvas that the shift draws on too.
import { createEffect, onSettled, untrack } from "solid-js";
import type { StageId } from "@laris/game/stages";
import type * as View from "../shift/view";
import type { Screen } from "./screen";
import "./village.css";

export function Village(props: {
  village: View.Village;
  backdrop: View.Backdrop;
  screen: Screen;
  // Of a result.
  stage?: StageId;
  served?: number;
  onFail: () => void;
}) {
  const { village, backdrop, stage, served } = untrack(() => ({ ...props }));
  let open: ReturnType<View.Village["openBackdrop"]>;
  onSettled(() => {
    open = village.openBackdrop(backdrop, stage, served);
    if (!open) {
      props.onFail();
      return;
    }
    // This draws at once, also in a hidden tab.
    open.resize(untrack(() => props.screen.scale));
    globalThis.loaded?.("title");
    return () => open?.dispose();
  });
  createEffect(
    () => props.screen,
    ({ scale }) => open?.resize(scale),
  );
  return <div class="village">{village.canvas}</div>;
}
