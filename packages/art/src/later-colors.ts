// The colors that only Worlds 2 to 6 use, copied from design/tokens.json. A drawing that uses one
// imports this file.
import { colors } from "./colors";

export const LATER_COLORS = {
  // World 2: Market.
  "note-purple": "#d3b8e8",
  "note-green": "#b2e0bb",
  "coin-silver": "#dbe3e6",
  "coin-silver-side": "#8b9ca2",
  "coin-copper": "#efad7a",
  "coin-copper-side": "#b06a35",
  tomato: "#e2492f",
  "tomato-shade": "#b8301e",
  fish: "#7fb2cc",
  "fish-shade": "#5b8ea9",
  bamboo: "#d9ae63",
  "bamboo-shade": "#ad8038",
  "town-a": "#f3ddc3",
  "town-b": "#d3e3e4",
  "town-window": "#a9cfd3",
  // World 3: Bakery.
  crust: "#e2a04e",
  "crust-shade": "#c17d30",
  "crust-light": "#f2c27c",
  "bake-wall": "#fbe9d8",
  "bake-low": "#f4cfc8",
  "bake-wood-shade": "#c49c70",
  "bake-frame": "#fff8ec",
  tray: "#cfd8dc",
  "tray-shade": "#9fb0b8",
  gold: "#f2c230",
  // World 4: Minimarket.
  "answer-right": "#cdefd8",
  om: "#4d79c4",
  oil: "#f7b927",
  "oil-shade": "#d9940c",
  "mini-wall": "#ebe8f8",
  "mini-low": "#cfd8ec",
  "mini-shelf": "#fbfbfe",
  belt: "#33424f",
  // World 5: Hypermarket.
  orange: "#ef7d1a",
  "orange-shade": "#c4600c",
  fan: "#3fb3a6",
  "fan-shade": "#2b8a80",
  "hyper-wall": "#fdf3df",
  "hyper-low": "#f7d9b4",
  "hyper-shelf": "#c3d0da",
  "hyper-shelf-shade": "#a5b5c2",
  // World 6: Branches.
  seashell: "#fbe3cf",
  "seashell-line": "#cf8f69",
  "seashell-shade": "#efc1a0",
  sogan: "#7d4a22",
  "sogan-shade": "#5c3416",
} as const;

Object.assign(colors, LATER_COLORS);
