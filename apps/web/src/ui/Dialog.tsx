import { onSettled } from "solid-js";
import type { Element } from "solid-js";
import "./dialog.css";

// A card over a screen. It is a modal <dialog>, so the browser keeps the focus in it, closes it on
// Escape and gives the focus back. The focus goes to its first button.
export function Dialog(props: {
  class: string;
  labelledBy: string;
  describedBy?: string;
  // The scale of the screen under it: the dialog is drawn outside that screen.
  scale: number;
  // Called after it closed, by `close` or by Escape.
  onClose: () => void;
  children: (close: () => void) => Element;
}) {
  let dialog!: HTMLDialogElement;
  onSettled(() => dialog.showModal());

  return (
    <dialog
      ref={(element) => (dialog = element)}
      class={["lm dialog", props.class]}
      style={{ transform: `scale(${props.scale})` }}
      aria-labelledby={props.labelledBy}
      aria-describedby={props.describedBy}
      onClose={() => props.onClose()}
    >
      {props.children(() => dialog.close())}
    </dialog>
  );
}
