// World 4's road as a drawing, for `?look=2d`. Loaded with import(), so no other player downloads it.
import {
  hypermarketGate,
  minimarketMapAhead,
  minimarketMapBack,
  minimarketMapFront,
  minimarketMapWalked,
} from "@laris/art/minimarket-map";
import { flatChild } from "../map/flat-child";
import type { Road } from "./set";

export const road: Road = {
  back: minimarketMapBack,
  walked: minimarketMapWalked,
  ahead: minimarketMapAhead,
  gate: hypermarketGate,
  front: minimarketMapFront,
  child: flatChild,
};
