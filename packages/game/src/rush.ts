// What the screen reads about a rush. The rules of it are in shift.ts.
import { linesOf } from "./customer";
import type { Shift } from "./shift";
import { STAGES } from "./stages";
import type { Stage } from "./stages";

export type RushState = "before" | "soon" | "starting" | "now" | "over";

// Undefined in a stage without a rush.
export function rushOf({ stage, index, customer, startingUntil }: Shift): RushState | undefined {
  const { rush }: Stage = STAGES[stage];
  if (!rush) {
    return undefined;
  }
  if (startingUntil !== undefined) {
    return "starting";
  }
  if (customer.rush) {
    return "now";
  }
  if (index > rush.to) {
    return "over";
  }
  // The customer before the rush: at their last sum, past it, or gone.
  const { phase, line, items } = customer;
  const done = phase !== "asking" || line === linesOf(items).length - 1;
  return index === rush.from - 1 && done ? "soon" : "before";
}
