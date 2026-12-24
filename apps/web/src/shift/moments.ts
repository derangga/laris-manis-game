// When things happened on the game clock, for the drawing. The shift itself holds no animation.
import { totalOf, type Customer } from "@laris/game/customer";
import { expire, isOver, patienceLeft, shiftLeft, type Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import { isHelping } from "./help";

// How long a goodbye wave takes when nobody is waiting to step up, and how long a walk takes.
export const GOODBYE_MS = 2000;
export const WALK_MS = 600;

export type Moments = {
  // Item position to the end of its press.
  readonly pressed: Map<number, number>;
  payingAt?: number | undefined;
  // Nenek came in.
  helpAt?: number;
  // The customer at the station stepped up. Nothing for the one who was there at the start.
  arrivedAt?: number;
  // The last customer who left: they stand for `hold`, then walk off.
  departure?: {
    readonly index: number;
    readonly at: number;
    readonly hold: number;
    // false: their patience ran out.
    readonly served: boolean;
    readonly total: number;
  };
  // 0:00 passed, so the people who wait go home.
  closedAt?: number;
};

const hasLeft = ({ phase }: Customer) => phase === "leaving" || phase === "gaveUp";

// Notes what changed. `after` may be several deadlines later than `before`.
export function observe(moments: Moments, before: Shift, after: Shift, now: number): void {
  const arrived = after.index > before.index;
  if (!hasLeft(before.customer) && (arrived || hasLeft(after.customer))) {
    moments.departure = {
      index: before.index,
      at: now,
      // The next one is here already, or coming, or nobody is.
      hold: arrived ? 0 : after.wait.kind === "arrival" ? STAGES[after.stage].gap : GOODBYE_MS,
      served: !arrived && after.customer.phase === "leaving",
      total: totalOf(before.customer.items),
    };
  }
  if (!isHelping(before.customer) && isHelping(after.customer)) moments.helpAt = now;
  if (arrived) {
    moments.arrivedAt = now;
    moments.payingAt = undefined;
    moments.pressed.clear();
  }
  if (before.clock.kind !== "closing" && after.clock.kind === "closing") moments.closedAt = now;
}

// A tap can come before a late timer. It was meant for the customer on screen, so it is stale
// once the next one is due.
export function beforeTap(shift: Shift, now: number) {
  const next = expire(shift, now).shift;
  return { shift: next, stale: next.index !== shift.index };
}

// The items of a customer who stepped up come after WALK_MS, also with reduced motion, so a
// double tap on the money never lands on one.
export const isStocked = ({ arrivedAt }: Moments, now: number): boolean =>
  arrivedAt === undefined || now - arrivedAt >= WALK_MS;

// The money of the last customer lies there, at least while the next one walks up.
export const isPaidShown = ({ departure }: Moments, now: number): boolean =>
  departure !== undefined &&
  departure.served &&
  now - departure.at < Math.max(departure.hold, WALK_MS);

// The result comes once the shift is over and everyone has gone home (#20 too).
function isResultDue(shift: Shift, moments: Moments, now: number, still: boolean): boolean {
  const { departure, closedAt } = moments;
  const walk = still ? 0 : WALK_MS;
  return (
    isOver(shift) &&
    (departure === undefined || now - departure.at >= departure.hold + walk) &&
    (closedAt === undefined || now - closedAt >= GOODBYE_MS + walk)
  );
}

// m:ss, rounded up, so it shows 0:00 only at the end.
export function clockText(ms: number): string {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// What the DOM shows that changes with time alone.
export function hudOf(shift: Shift, moments: Moments, now: number, still: boolean) {
  const { arrivedAt, departure } = moments;
  const arrived = still || arrivedAt === undefined || now - arrivedAt >= WALK_MS;
  const walking = departure?.index === shift.index && now - departure.at >= departure.hold;
  const left = shiftLeft(shift, now);
  const patience = patienceLeft(shift, now);
  return {
    clock: left === null ? null : clockText(left),
    // 100 to 0. Gone as soon as the total is right.
    patience:
      patience === null || !arrived || shift.customer.phase !== "asking"
        ? null
        : Math.ceil(patience * 100),
    // The customer at the station stands there to speak.
    talking: arrived && !walking,
    stocked: isStocked(moments, now),
    // The total beside the money.
    paid: departure && isPaidShown(moments, now) ? departure.total : null,
    resultDue: isResultDue(shift, moments, now, still),
  };
}
