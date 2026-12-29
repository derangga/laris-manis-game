import { customerAt } from "./customer";
import { present } from "./present";
import type { Customer } from "./customer";
import type { Money } from "./money";
import { STAGES } from "./stages";
import type { Stage, StageId } from "./stages";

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

// The patience meter of a front customer who is not served. `left` is patience as for the served
// one, and may be under 0 in the second of grace.
export type Meter =
  | { readonly kind: "half"; readonly endsAt: number }
  | { readonly kind: "stopped"; readonly left: number };

// The front customer of a queue is customerAt(stage, seed, index), and index % 2 is the queue.
export type Front = { readonly index: number; readonly meter: Meter };

export type Queues = {
  // By queue. null: that front customer is being served, or has gone home.
  readonly fronts: readonly [Front | null, Front | null];
  // How many were picked to be served.
  readonly picked: number;
};

export type Shift = {
  readonly stage: StageId;
  readonly options: ShiftOptions;
  readonly seed: number;
  // The customer being served is customerAt(stage, seed, index). Those after it are waiting.
  // With two queues it can go down, and during the choice it is the front of the left queue.
  readonly index: number;
  readonly customer: Customer;
  readonly served: number;
  // Wrong first tries, of totals and of change together. 0 also means no wrong try at all.
  readonly wrongFirstTries: number;
  readonly clock: Clock;
  readonly wait: Wait;
  readonly pausedAt: number | null;
  // "Serbu!" is on the screen until then. Absent at every other moment.
  readonly startingUntil?: number;
  // Absent: one queue.
  readonly queues?: Queues;
  // World 6: the total of the largest order that counts as served. Absent: none yet.
  readonly largestTotal?: Money;
  // World 6: what was answered in the profit report. Absent: nothing yet.
  readonly report?: { readonly misses: number; readonly solved: boolean };
};

// What apply() and expire() return. Every effect so far shows when the old and new shift are
// compared, so the shift is all there is.
export type Step = { readonly shift: Shift };

// A customer leaves this long after the meter looks empty, so a slightly late tap still counts.
export const GRACE = 1000;

// How long "Serbu!" stops time.
export const RUSH_MS = 1800;

export const NONE: Wait = { kind: "none" };

// Patience and shift length of this shift. Nenek's help rounds up to whole seconds.
const lengthened = (options: ShiftOptions, ms: number): number =>
  options.patient ? Math.ceil((ms * 1.5) / 1000) * 1000 : ms;

export const patienceOf = ({ stage, options, customer }: Shift): number => {
  const { patience, rush }: Stage = STAGES[stage];
  return lengthened(options, customer.rush && rush ? rush.patience : patience);
};

export const lengthOf = ({ stage, options }: Shift): number =>
  lengthened(options, STAGES[stage].length);

const hasLeft = ({ customer }: Shift): boolean =>
  customer.phase === "leaving" || customer.phase === "gaveUp";

type QueueRules = {
  // The choice of who is next. Nobody is served.
  readonly open: (shift: Shift, at: number) => Shift;
  readonly pick: (shift: Shift, queue: 0 | 1, now: number) => Shift;
  // A front customer ran out of patience, and the next one of that queue steps up.
  readonly step: (shift: Shift, queue: 0 | 1, at: number) => Shift;
  // Sets the speed of the meters of the front customers.
  readonly retime: (shift: Shift, now: number) => Shift;
  // Both front customers go home, and count for nothing.
  readonly close: (shift: Shift) => Shift;
  readonly resume: (shift: Shift, by: number) => Shift;
};

// queues.ts adds itself here, so that its rules are not in the first download.
let queueRules: QueueRules | undefined;
export const addQueues = (rules: QueueRules): void => {
  queueRules = rules;
};
export const theQueues = (): QueueRules => present(queueRules, "the rules of two queues");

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
  const timed = options.timer ? withClock(shift, now) : shift;
  const { queues }: Stage = STAGES[stage];
  return queues
    ? theQueues().open({ ...timed, queues: { fronts: [null, null], picked: 0 } }, now)
    : timed;
}

function withClock(shift: Shift, now: number): Shift {
  const { options } = shift;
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

// How many have come to the station.
const came = ({ index, queues }: Shift): number => queues?.picked ?? index + 1;

// The customer at the station leaves at `at`.
export function leave(shift: Shift, phase: "leaving" | "gaveUp", at: number): Shift {
  const clock: Clock =
    shift.clock.kind === "still" ? { kind: "running", endsAt: at + lengthOf(shift) } : shift.clock;
  const another = clock.kind === "running" || (clock.kind === "off" && came(shift) < clock.limit);
  const { gap, rush }: Stage = STAGES[shift.stage];
  // Inside a rush the next one is there at once.
  const inRush = shift.customer.rush && rush && shift.index < rush.to;
  const left: Shift = {
    ...shift,
    clock,
    customer: { ...shift.customer, phase },
    wait: another ? { kind: "arrival", at: at + (inRush ? 0 : gap) } : NONE,
  };
  if (!left.queues) {
    return left;
  }
  return another ? theQueues().retime(left, at) : theQueues().close(left);
}

// The wait after a right total: the meter keeps what is left.
export function stopPatience(shift: Shift, now: number): Wait {
  const { wait } = shift;
  if (wait.kind !== "patience") {
    return wait;
  }
  return { kind: "stopped", left: Math.max(0, wait.endsAt - GRACE - now) };
}

export function nextDeadline(shift: Shift): number | null {
  const { clock, wait, pausedAt, startingUntil, queues } = shift;
  if (pausedAt !== null) {
    return null;
  }
  const times: Array<number> = startingUntil === undefined ? [] : [startingUntil];
  if (clock.kind === "running") {
    times.push(clock.endsAt);
  }
  if (wait.kind === "patience") {
    times.push(wait.endsAt);
  }
  if (wait.kind === "arrival") {
    times.push(wait.at);
  }
  for (const front of queues?.fronts ?? []) {
    if (front?.meter.kind === "half") {
      times.push(front.meter.endsAt);
    }
  }
  return times.length > 0 ? Math.min(...times) : null;
}

// "Serbu!" moves every deadline, as a pause of its length would.
function startRush(shift: Shift, at: number): Shift {
  const until = at + RUSH_MS;
  return { ...resume({ ...shift, pausedAt: at }, until), startingUntil: until };
}

// Deadlines at the same time are taken in the order of the tests here.
function passDeadline(shift: Shift, at: number): Shift {
  const { clock, wait, queues } = shift;
  // Alone at its time, as startRush() puts every other deadline after it.
  if (shift.startingUntil === at) {
    const { startingUntil: _, ...started } = shift;
    return started;
  }
  // Checked first: an arrival due at 0:00 does not happen.
  if (clock.kind === "running" && clock.endsAt === at) {
    const closed: Shift = {
      ...shift,
      clock: { kind: "closing" },
      wait: wait.kind === "arrival" ? NONE : wait,
    };
    return queues ? theQueues().close(closed) : closed;
  }
  // Before the station: its customer leaving would stop a meter that is due now.
  const out = ([0, 1] as const).find((queue) => {
    const meter = queues?.fronts[queue]?.meter;
    return meter?.kind === "half" && meter.endsAt === at;
  });
  if (out !== undefined) {
    return theQueues().step(shift, out, at);
  }
  if (wait.kind === "patience" && wait.endsAt === at) {
    return leave(shift, "gaveUp", at);
  }
  if (queues) {
    return theQueues().open(shift, at);
  }
  const index = shift.index + 1;
  const arrived: Shift = { ...shift, index, customer: customerAt(shift.stage, shift.seed, index) };
  const next: Shift = {
    ...arrived,
    wait:
      clock.kind === "off" ? NONE : { kind: "patience", endsAt: at + patienceOf(arrived) + GRACE },
  };
  const { rush }: Stage = STAGES[shift.stage];
  return index === rush?.from ? startRush(next, at) : next;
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
  const { clock, wait, pausedAt, startingUntil } = shift;
  if (pausedAt === null) {
    return shift;
  }
  const length = now - pausedAt;
  const running: Shift = {
    ...shift,
    pausedAt: null,
    clock: clock.kind === "running" ? { ...clock, endsAt: clock.endsAt + length } : clock,
    wait: postponed(wait, length),
    ...(startingUntil !== undefined && { startingUntil: startingUntil + length }),
  };
  return running.queues ? theQueues().resume(running, length) : running;
}

// Also works on a paused shift, because the setting is changed in the pause dialog.
export function stopTimer(shift: Shift, now: number): Shift {
  const current = expire(shift, now).shift;
  const { clock, customer } = current;
  if (clock.kind === "off" || isOver(current)) {
    return current;
  }
  const count = came(current);
  const target = STAGES[current.stage].target + 2;
  // After 0:00 the customer being served is the last one. During the choice, one more is served.
  const most = customer.phase === "choosing" ? Math.max(target, count + 1) : target;
  const limit = clock.kind === "closing" ? count : most;
  const coming = current.wait.kind === "arrival" && count < limit;
  const stopped: Shift = {
    ...current,
    clock: { kind: "off", limit },
    wait: coming ? current.wait : NONE,
  };
  if (!stopped.queues) {
    return stopped;
  }
  return hasLeft(stopped) && !coming
    ? theQueues().close(stopped)
    : theQueues().retime(stopped, now);
}

// The rest is for the screen. While paused, and during "Serbu!", the values stand still.

const readAt = ({ pausedAt, startingUntil }: Shift, now: number): number =>
  Math.max(pausedAt ?? now, startingUntil ?? -Infinity);

export const isOver = (shift: Shift): boolean =>
  shift.wait.kind === "none" &&
  // Both front customers went home during the choice.
  (hasLeft(shift) || (shift.customer.phase === "choosing" && !shift.queues?.fronts[0]));

// Milliseconds on the shift clock, or null when there is no clock.
export function shiftLeft(shift: Shift, now: number): number | null {
  const { clock } = shift;
  switch (clock.kind) {
    case "still":
      return lengthOf(shift);
    case "running":
      return Math.max(0, clock.endsAt - readAt(shift, now));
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
  const left = wait.endsAt - GRACE - readAt(shift, now);
  return Math.min(1, Math.max(0, left / patienceOf(shift)));
}
