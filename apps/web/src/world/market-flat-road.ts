// World 2's road as a drawing, for `?look=2d`. In its own file, so that nobody else downloads it.
import {
  bakeryGate,
  marketMapAhead,
  marketMapBack,
  marketMapFront,
  marketMapWalked,
} from "@laris/art/market-map";
import { flatChild } from "../map/flat-child";
import type { Road } from "./set";

export const road: Road = {
  back: marketMapBack,
  walked: marketMapWalked,
  ahead: marketMapAhead,
  gate: bakeryGate,
  front: marketMapFront,
  child: flatChild,
};
