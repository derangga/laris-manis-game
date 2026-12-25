// The two queues of 4-3 and 4-4. Loaded only with the minimarket, so nothing here is in the first
// download.
import { customerAt, isHelping } from "./customer";
import { present } from "./present";
import { addQueues, GRACE, NONE, patienceOf } from "./shift";
import type { Front, Meter, Queues, Shift, Wait } from "./shift";

type Queue = 0 | 1;

const queuesOf = (shift: Shift): Queues => present(shift.queues, "the queues");

// The patience left at `now`. A front meter runs at half speed.
const leftOf = (meter: Meter, now: number): number =>
  meter.kind === "stopped" ? meter.left : (meter.endsAt - GRACE - now) / 2;

// How fast the meters of the front customers run: the table of "Two queues" in the system design.
function speedOf({ clock, customer }: Shift): Meter["kind"] {
  const solving = customer.phase === "asking" && !isHelping(customer) && !customer.missing?.open;
  const working = customer.phase === "choosing" || solving;
  return clock.kind === "running" && working ? "half" : "stopped";
}

// The same speed again leaves the meter alone, so its deadline does not move.
function atSpeed(front: Front | null, kind: Meter["kind"], now: number): Front | null {
  if (!front || front.meter.kind === kind) {
    return front;
  }
  const left = leftOf(front.meter, now);
  const meter: Meter = kind === "half" ? { kind, endsAt: now + left * 2 + GRACE } : { kind, left };
  return { ...front, meter };
}

const withFronts = (shift: Shift, [left, right]: Queues["fronts"]): Shift => ({
  ...shift,
  queues: { ...queuesOf(shift), fronts: [left, right] },
});

function retime(shift: Shift, now: number): Shift {
  const [left, right] = queuesOf(shift).fronts;
  const kind = speedOf(shift);
  return withFronts(shift, [atSpeed(left, kind, now), atSpeed(right, kind, now)]);
}

// A new front customer, with full patience. retime() starts the meter.
const arrive = (shift: Shift, index: number): Front => ({
  index,
  meter: { kind: "stopped", left: patienceOf(shift) },
});

// During the choice, shift.customer is the front of the left queue, only so that there is one.
function shown(shift: Shift): Shift {
  const { index } = present(queuesOf(shift).fronts[0], "the left front");
  const customer = customerAt(shift.stage, shift.seed, index);
  return { ...shift, index, customer: { ...customer, phase: "choosing" } };
}

function open(shift: Shift, at: number): Shift {
  const [left, right] = queuesOf(shift).fronts;
  // At the start both are new. Later it is the one behind the customer who left.
  const fronts: Queues["fronts"] =
    !left && !right
      ? [arrive(shift, 0), arrive(shift, 1)]
      : [left ?? arrive(shift, shift.index + 2), right ?? arrive(shift, shift.index + 2)];
  return retime(shown({ ...withFronts(shift, fronts), wait: NONE }), at);
}

// The meter of the served customer, who keeps what is left and goes on at normal speed.
function served({ clock }: Shift, left: number, now: number): Wait {
  if (clock.kind === "still") {
    return { kind: "stopped", left };
  }
  return clock.kind === "off" ? NONE : { kind: "patience", endsAt: now + left + GRACE };
}

function pick(shift: Shift, queue: Queue, now: number): Shift {
  const { fronts, picked } = queuesOf(shift);
  const { index, meter } = present(fronts[queue], "a front customer");
  const [left, right] = fronts;
  return {
    ...shift,
    index,
    customer: customerAt(shift.stage, shift.seed, index),
    wait: served(shift, leftOf(meter, now), now),
    queues: { fronts: queue === 0 ? [null, right] : [left, null], picked: picked + 1 },
  };
}

function step(shift: Shift, queue: Queue, at: number): Shift {
  const [left, right] = queuesOf(shift).fronts;
  const next = arrive(shift, present(queuesOf(shift).fronts[queue], "a front").index + 2);
  const stepped = withFronts(shift, queue === 0 ? [next, right] : [left, next]);
  return retime(shift.customer.phase === "choosing" ? shown(stepped) : stepped, at);
}

const later = (front: Front | null, by: number): Front | null =>
  front?.meter.kind === "half"
    ? { ...front, meter: { ...front.meter, endsAt: front.meter.endsAt + by } }
    : front;

function resume(shift: Shift, by: number): Shift {
  const [left, right] = queuesOf(shift).fronts;
  return withFronts(shift, [later(left, by), later(right, by)]);
}

// The patience of a front customer, from 1 (full) to 0 (empty), or null when there is no meter to
// draw: the customer is served or gone, or there is no timer.
export function frontPatience(shift: Shift, queue: Queue, now: number): number | null {
  const front = shift.queues?.fronts[queue];
  if (!front || shift.clock.kind === "off") {
    return null;
  }
  const left = leftOf(front.meter, shift.pausedAt ?? now);
  return Math.min(1, Math.max(0, left / patienceOf(shift)));
}

// Registers itself, so that importing this file is all a world or a test has to do.
addQueues({
  open,
  pick,
  step,
  retime,
  close: (shift) => withFronts(shift, [null, null]),
  resume,
});
