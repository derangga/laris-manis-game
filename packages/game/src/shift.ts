import { customerAt } from "./customer";
import type { Customer } from "./customer";
import { STAGES } from "./stages";
import type { StageId } from "./stages";

export type Seat = "items" | "money";

export type ShiftOptions = {
  readonly players: "solo" | "coop";
  // false: no patience and no shift clock.
  readonly timer: boolean;
  // Nenek's help: patience and shift length x 1.5, rounded up.
  readonly patient: boolean;
  // Solo only: time stands still for the first customer.
  readonly guided: boolean;
};

// The shift clock. All times are in milliseconds, like `now`.
export type Clock =
  // A guided first customer: the shift length starts when they leave.
  | { readonly kind: "still" }
  | { readonly kind: "running"; readonly endsAt: number }
  // 0:00 has passed, so nobody new comes.
  | { readonly kind: "closing" }
  // No timer and no patience. The shift ends after `limit` customers.
  | { readonly kind: "off"; readonly limit: number };

// What time is doing to the customer at the station.
export type Wait =
  | { readonly kind: "patience"; readonly endsAt: number }
  // The meter stands still: a guided customer, or a right total.
  | { readonly kind: "stopped"; readonly left: number }
  // The customer left, and the next one is coming.
  | { readonly kind: "arrival"; readonly at: number }
  // No patience (no timer), or nobody else comes.
  | { readonly kind: "none" };

export type Shift = {
  readonly stage: StageId;
  readonly options: ShiftOptions;
  readonly seed: number;
  // The customer being served is customerAt(stage, seed, index). Those after it are waiting.
  readonly index: number;
  readonly customer: Customer;
  readonly served: number;
  // Wrong first tries, of totals and of change together. 0 also means no wrong try at all.
  readonly wrongFirstTries: number;
  readonly clock: Clock;
  readonly wait: Wait;
  readonly pausedAt: number | null;
};

// What apply() and expire() return. Every effect so far shows when the old and new shift are
// compared, so the shift is all there is.
export type Step = { readonly shift: Shift };

// A customer leaves this long after the meter looks empty, so a slightly late tap still counts.
const GRACE = 1000;

const NONE: Wait = { kind: "none" };

// Patience and shift length of this shift. Nenek's help rounds up to whole seconds.
const lengthened = (options: ShiftOptions, ms: number): number =>
  options.patient ? Math.ceil((ms * 1.5) / 1000) * 1000 : ms;

const patienceOf = ({ stage, options }: Shift): number =>
  lengthened(options, STAGES[stage].patience);

const lengthOf = ({ stage, options }: Shift): number => lengthened(options, STAGES[stage].length);

const hasLeft = ({ customer }: Shift): boolean =>
  customer.phase === "leaving" || customer.phase === "gaveUp";

export function start(stage: StageId, options: ShiftOptions, seed: number, now: number): Shift {
  const shift: Shift = {
    stage,
    options,
    seed,
    index: 0,
    customer: customerAt(stage, seed, 0),
    served: 0,
    wrongFirstTries: 0,
    clock: { kind: "off", limit: STAGES[stage].target + 2 },
    wait: NONE,
    pausedAt: null,
  };
  if (!options.timer) {
    return shift;
  }
  const patience = patienceOf(shift);
  if (options.guided && options.players === "solo") {
    return { ...shift, clock: { kind: "still" }, wait: { kind: "stopped", left: patience } };
  }
  return {
    ...shift,
    clock: { kind: "running", endsAt: now + lengthOf(shift) },
    wait: { kind: "patience", endsAt: now + patience + GRACE },
  };
}

// The customer at the station leaves at `at`.
export function leave(shift: Shift, phase: "leaving" | "gaveUp", at: number): Shift {
  const clock: Clock =
    shift.clock.kind === "still" ? { kind: "running", endsAt: at + lengthOf(shift) } : shift.clock;
  const another =
    clock.kind === "running" || (clock.kind === "off" && shift.index + 1 < clock.limit);
  return {
    ...shift,
    clock,
    customer: { ...shift.customer, phase },
    wait: another ? { kind: "arrival", at: at + STAGES[shift.stage].gap } : NONE,
  };
}

// The wait after a right total: the meter keeps what is left.
export function stopPatience(shift: Shift, now: number): Wait {
  const { wait } = shift;
  if (wait.kind !== "patience") {
    return wait;
  }
  return { kind: "stopped", left: Math.max(0, wait.endsAt - GRACE - now) };
}

export function nextDeadline({ clock, wait, pausedAt }: Shift): number | null {
  if (pausedAt !== null) {
    return null;
  }
  const times: Array<number> = [];
  if (clock.kind === "running") {
    times.push(clock.endsAt);
  }
  if (wait.kind === "patience") {
    times.push(wait.endsAt);
  }
  if (wait.kind === "arrival") {
    times.push(wait.at);
  }
  return times.length > 0 ? Math.min(...times) : null;
}

function passDeadline(shift: Shift, at: number): Shift {
  const { clock, wait } = shift;
  // Checked first: an arrival due at 0:00 does not happen.
  if (clock.kind === "running" && clock.endsAt === at) {
    return { ...shift, clock: { kind: "closing" }, wait: wait.kind === "arrival" ? NONE : wait };
  }
  if (wait.kind === "patience") {
    return leave(shift, "gaveUp", at);
  }
  const index = shift.index + 1;
  return {
    ...shift,
    index,
    customer: customerAt(shift.stage, shift.seed, index),
    wait:
      clock.kind === "off" ? NONE : { kind: "patience", endsAt: at + patienceOf(shift) + GRACE },
  };
}

// Handles every deadline up to `now`, each at its own time, so a late timer changes nothing.
export function expire(shift: Shift, now: number): Step {
  let next = shift;
  for (let at = nextDeadline(next); at !== null && at <= now; at = nextDeadline(next)) {
    next = passDeadline(next, at);
  }
  return { shift: next };
}

export function pause(shift: Shift, now: number): Shift {
  if (shift.pausedAt !== null) {
    return shift;
  }
  return { ...expire(shift, now).shift, pausedAt: now };
}

function postponed(wait: Wait, by: number): Wait {
  if (wait.kind === "patience") {
    return { ...wait, endsAt: wait.endsAt + by };
  }
  if (wait.kind === "arrival") {
    return { ...wait, at: wait.at + by };
  }
  return wait;
}

export function resume(shift: Shift, now: number): Shift {
  const { clock, wait, pausedAt } = shift;
  if (pausedAt === null) {
    return shift;
  }
  const length = now - pausedAt;
  return {
    ...shift,
    pausedAt: null,
    clock: clock.kind === "running" ? { ...clock, endsAt: clock.endsAt + length } : clock,
    wait: postponed(wait, length),
  };
}

// Also works on a paused shift, because the setting is changed in the pause dialog.
export function stopTimer(shift: Shift, now: number): Shift {
  const current = expire(shift, now).shift;
  const { clock, index } = current;
  if (clock.kind === "off" || isOver(current)) {
    return current;
  }
  // After 0:00 the customer being served is the last one.
  const limit = clock.kind === "closing" ? index + 1 : STAGES[current.stage].target + 2;
  const coming = current.wait.kind === "arrival" && index + 1 < limit;
  return { ...current, clock: { kind: "off", limit }, wait: coming ? current.wait : NONE };
}

// The rest is for the screen. While paused, the values stand still.

export const isOver = (shift: Shift): boolean => hasLeft(shift) && shift.wait.kind === "none";

// Milliseconds on the shift clock, or null when there is no clock.
export function shiftLeft(shift: Shift, now: number): number | null {
  const { clock } = shift;
  switch (clock.kind) {
    case "still":
      return lengthOf(shift);
    case "running":
      return Math.max(0, clock.endsAt - (shift.pausedAt ?? now));
    case "closing":
      return 0;
    case "off":
      return null;
  }
}

// From 1 (full) to 0 (empty), or null when there is no meter to draw.
export function patienceLeft(shift: Shift, now: number): number | null {
  const { wait } = shift;
  if (shift.clock.kind === "off") {
    return null;
  }
  if (shift.customer.phase === "gaveUp") {
    return 0;
  }
  if (wait.kind === "stopped") {
    return wait.left / patienceOf(shift);
  }
  if (wait.kind !== "patience") {
    return null;
  }
  const left = wait.endsAt - GRACE - (shift.pausedAt ?? now);
  return Math.min(1, Math.max(0, left / patienceOf(shift)));
}
