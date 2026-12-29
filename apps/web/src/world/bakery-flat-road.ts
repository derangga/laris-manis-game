// World 3's road as a drawing, for `?look=2d`. Loaded with import(), so no other player downloads it.
import {
  bakeryMapAhead,
  bakeryMapBack,
  bakeryMapFront,
  bakeryMapWalked,
  minimarketGate,
} from "@laris/art/bakery-map";
import { flatChild } from "../map/flat-child";
import type { Road } from "./set";

export const road: Road = {
  back: bakeryMapBack,
  walked: bakeryMapWalked,
  ahead: bakeryMapAhead,
  gate: minimarketGate,
  front: bakeryMapFront,
  child: flatChild,
};
