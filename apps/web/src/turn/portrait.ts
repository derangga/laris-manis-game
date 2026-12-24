// What a portrait window does to the game, which is landscape only: the turn-phone screen covers it,
// until the player plays it sideways. ui/game.css and ui/dialog.css do the turning.
import { present } from "../present";

const portrait = matchMedia("(orientation: portrait)");
// Chosen with Main, for this visit only.
let sideways = false;

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
portrait.addEventListener("change", tell);

// While true, the turn-phone screen covers the game and a shift waits.
export const blocked = () => portrait.matches && !sideways;
export const turned = () => portrait.matches && sideways;

// Hears every turn of the window, and the choice to play sideways. Returns how to stop.
export function watchTurn(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function drawSideways() {
  sideways = true;
  // CSS turns it only in a portrait window, so it is never turned in a landscape one.
  present(document.querySelector(".game"), ".game").classList.add("sideways");
  tell();
}

// The size of the box the game is drawn in, safe areas included.
export const gameSize = () =>
  turned()
    ? { width: innerHeight, height: innerWidth }
    : { width: innerWidth, height: innerHeight };
