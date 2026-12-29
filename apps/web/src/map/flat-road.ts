// World 1's road as a drawing, for `?look=2d`. In its own file, so that nobody else downloads it.
import { mapAhead, mapBack, mapFront, mapWalked, marketGate } from "@laris/art/map";
import type { Road } from "../world/set";
import { flatChild } from "./flat-child";

export const road: Road = {
  back: mapBack,
  walked: mapWalked,
  ahead: mapAhead,
  gate: marketGate,
  front: mapFront,
  child: flatChild,
};
