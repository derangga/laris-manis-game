// How far the giving of change is. All of it on the game clock, so a pause holds it.
import type { Shift } from "@laris/game/shift";
import type { ChangeStep, Moments } from "../../shift/moments";

// The note lies on the counter this long before the drawer opens.
export const TAKE_MS = 1000;
// How long the customer takes the right change, before they wave.
export const GIVE_MS = 1000;

export function stepOf(
  { customer, index }: Shift,
  { takenAt = 0, departure }: Moments,
  now: number,
): ChangeStep | undefined {
  if (customer.phase === "change") {
    return now - takenAt < TAKE_MS ? "take" : "open";
  }
  const giving = departure?.changed && departure.index === index && now - departure.at < GIVE_MS;
  return giving ? "give" : undefined;
}
