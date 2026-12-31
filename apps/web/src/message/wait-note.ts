// The note while a stage or a map is on its way, under the stage card or else at the foot of the screen.
// It is not a card, so that any tap still reaches what is under it. It is in the first download, as a
// slow network is what it is for.
import { m } from "../paraglide/messages.js";
import "./wait-note.css";

// Returns how to take it away.
export function waitNote() {
  const note = document.createElement("p");
  note.className = "lm wait-note";
  note.setAttribute("role", "status");
  (
    document.querySelector("dialog[open]:not(.turn)") ?? document.querySelector(".map, .title")
  )?.append(note);
  // Written after it is in the page, so that a screen reader hears it.
  setTimeout(() => (note.textContent = m.message_wait()), 50);
  return () => note.remove();
}
