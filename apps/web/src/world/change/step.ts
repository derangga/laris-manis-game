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
  // With the next one here already, the one who left holds the tray only as long as they stand.
  const giving =
    departure?.changed &&
    now - departure.at < (departure.index === index ? GIVE_MS : departure.hold);
  return giving ? "give" : undefined;
}
