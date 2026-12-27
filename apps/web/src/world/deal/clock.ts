// The clock on the wall of the midnight sale: ten minutes, from 23.50 to 00.00, over one shift.
import { lengthOf } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { hasLeft } from "../../shift/moments";

const MINUTES = 10;

// The part of the shift that has passed: of its time, or without a timer of its customers.
function passed(shift: Shift, left: string | null): number {
  const { clock, index, customer } = shift;
  if (clock.kind === "off") {
    return (index + Number(hasLeft(customer))) / clock.limit;
  }
  if (left === null) {
    return 0;
  }
  const [minutes = 0, seconds = 0] = left.split(":").map(Number);
  return 1 - ((minutes * 60 + seconds) * 1000) / lengthOf(shift);
}

// `left` is the shift clock as the screen shows it. `before` is what the wall showed: it never goes
// back, also when the timer is switched off in the middle.
export const shopMinutes = (shift: Shift, left: string | null, before = 0): number =>
  Math.max(before, Math.min(MINUTES, Math.floor(MINUTES * passed(shift, left))));

export const shopTime = (minutes: number): string =>
  minutes < MINUTES ? `23.5${minutes}` : "00.00";
