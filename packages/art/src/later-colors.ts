// The colors that only Worlds 2 to 6 use, copied from design/tokens.json. A drawing that uses one
// imports this file.
import { colors } from "./colors";

export const LATER_COLORS = {
  // World 2: Market.
  "key-soft": "#bfede6",
  "note-purple": "#d3b8e8",
  "note-green": "#b2e0bb",
  "coin-silver": "#dbe3e6",
  "coin-silver-side": "#8b9ca2",
  "coin-copper": "#efad7a",
  "coin-copper-side": "#b06a35",
  tomato: "#e2492f",
  "tomato-shade": "#b8301e",
  carrot: "#f28f31",
  "carrot-shade": "#cf6f16",
  "corn-line": "#d99b12",
  fish: "#7fb2cc",
  "fish-shade": "#5b8ea9",
  "fish-belly": "#d8e9ef",
  shell: "#8b5a34",
  crate: "#c99655",
  "crate-shade": "#a97840",
  bamboo: "#d9ae63",
  "bamboo-light": "#efcf8f",
  "bamboo-shade": "#ad8038",
  "shell-shade": "#693f21",
  "town-a": "#f3ddc3",
  "town-a-shade": "#e2c6a4",
  "town-b": "#d3e3e4",
  "town-b-shade": "#b9cfd1",
  "town-c-shade": "#dcb5a8",
  "town-window": "#a9cfd3",
  plaza: "#a8d9b4",
} as const;

Object.assign(colors, LATER_COLORS);
