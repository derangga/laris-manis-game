// The note a customer holds out, their open hand and the money on the counter, as drawings. Only the
// flat look draws them: the sets of later worlds add their own to these.
import { cash } from "@laris/art/market-cash";
import { take } from "@laris/art/market-customers";
import { heldNotes } from "@laris/art/market-held";
import type { ChangeDrawings } from "./change";

export const changeDrawings: ChangeDrawings = {
  held: heldNotes,
  art: { hands: take, notes: cash },
};
