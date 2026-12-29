// When things happened on the game clock, for the drawing. The shift itself holds no animation.
import { totalOf } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import { expire, isOver, patienceLeft, shiftLeft } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import type { EffectId, Variant } from "../sound/effects";
import type { Line } from "../world/basket/queues";
import { isGuiding } from "./guide";
import { isHelping } from "./help";

// How long a goodbye wave takes when nobody is waiting to step up, and how long a walk takes.
export const GOODBYE_MS = 2000;
export const WALK_MS = 900;
// How long change is taken when the next one comes at once. It must end before their items come.
const HANDOVER_MS = 350;
// The note lies on the counter this long before the drawer opens.
export const TAKE_MS = 1000;
// A box stays green this long after it closes, before the next one or the sums.
export const BOX_MS = 1000;

// Where the giving of change is: the note on the counter, the drawer open, then the customer
// taking it. Undefined at every other moment.
export type ChangeStep = "take" | "open" | "give";

export type Moments = {
  // Comes with the set of a world with change.
  readonly stepOf?:
    | ((shift: Shift, moments: Moments, now: number) => ChangeStep | undefined)
    | undefined;
  // Who stands where, only with two queues.
  readonly line?: Line | undefined;
  // Item position to the end of its press.
  readonly pressed: Map<number, number>;
  payingAt?: number | undefined;
  // When the last box closed.
  packedAt?: number | undefined;
  // The money was taken, and change is due.
  takenAt?: number;
  // Nenek came in, or comes in then.
  helpAt?: number;
  // The customer at the station stepped up, the first one as the shift starts.
  arrivedAt: number;
  // The same of the one before: who came to the queue then may still be on the way there.
  cameAt?: number;
  // The last customer who left: they stand for `hold`, then walk off.
  departure?: {
    readonly index: number;
    readonly at: number;
    readonly hold: number;
    // false: their patience ran out.
    readonly served: boolean;
    readonly total: number;
    readonly customer: Customer;
    // They got change, so no money of theirs lies on the counter.
    readonly changed: boolean;
    // When they held out their money, for the 3D camera, which may still be on its way to it.
    readonly payingAt?: number | undefined;
  };
  // 0:00 passed, so the people who wait go home.
  closedAt?: number;
  // The profit report came, and its sum was solved.
  reportAt?: number;
  solvedAt?: number;
};

export const hasLeft = ({ phase }: Customer) => phase === "leaving" || phase === "gaveUp";

// Patience runs, and they can still give up.
export const isWaiting = ({ phase }: Customer) => phase === "packing" || phase === "asking";

export const isBoxClosed = ({ packedAt }: Moments, time: number): boolean =>
  packedAt !== undefined && time - packedAt < BOX_MS;

// The trays are on screen: while the boxes are filled, while one is green, and with a customer who
// left in the middle of it.
export const isPacking = ({ customer, index }: Shift, moments: Moments, time: number): boolean =>
  customer.phase === "packing" ||
  isBoxClosed(moments, time) ||
  (moments.departure?.index === index && moments.departure.customer.phase === "packing");

// A new customer is at the station. With two queues the number also goes down or stays, so there
// it is the end of the choice.
export const isNewCustomer = (before: Shift, after: Shift) =>
  after.queues
    ? before.customer.phase === "choosing" && after.customer.phase !== "choosing"
    : after.index > before.index;

// The customer at the station paid and went, or ran out of patience. The next one, or the choice,
// may be there already.
const wentAway = ({ customer, index }: Shift, after: Shift) =>
  customer.phase !== "choosing" &&
  !hasLeft(customer) &&
  (hasLeft(after.customer) ||
    after.customer.phase === "choosing" ||
    (!after.queues && after.index > index));

// The guide of 4-4 comes in once a scan finds no price. She may be there already, to help.
const guideCame = (before: Shift, after: Shift) =>
  !isNewCustomer(before, after) &&
  !isHelping(before.customer) &&
  !isGuiding(before) &&
  isGuiding(after);

// How long the one who left stands before walking off.
function holdOf(after: Shift, arrived: boolean): number {
  // The next one is here already, or coming, or nobody is.
  if (arrived) {
    return 0;
  }
  if (after.wait.kind !== "arrival") {
    return GOODBYE_MS;
  }
  // Inside a rush there is no gap, as leave() in the rules has it.
  const { gap, rush }: Stage = STAGES[after.stage];
  return after.customer.rush && rush && after.index < rush.to ? 0 : gap;
}

// Notes what changed. `after` may be several deadlines later than `before`.
export function observe(moments: Moments, before: Shift, after: Shift, now: number): void {
  const arrived = isNewCustomer(before, after);
  moments.line?.observe(before, after, now);
  if (wentAway(before, after)) {
    const changed = before.customer.phase === "change";
    moments.departure = {
      index: before.index,
      at: now,
      // Change is taken for a moment, also where the next one comes at once.
      hold: holdOf(after, arrived) || (changed ? HANDOVER_MS : 0),
      // Only one who was still waiting can have given up, also with the next one here already.
      served: !isWaiting(before.customer),
      total: totalOf(before.customer.items),
      changed,
      customer: before.customer,
      payingAt: moments.payingAt,
    };
  }
  if (after.customer.phase === "change" && before.customer.phase !== "change") {
    moments.takenAt = now;
    // A guide of change comes in as the drawer opens.
    if (isGuiding(after, "open")) {
      moments.helpAt = now + TAKE_MS;
    }
  }
  // A guide is there already when help follows.
  if (!isHelping(before.customer) && isHelping(after.customer) && !isGuiding(after, "open")) {
    moments.helpAt = now;
  }
  if (guideCame(before, after)) {
    moments.helpAt = now;
  }
  if (arrived) {
    moments.cameAt = moments.arrivedAt;
    moments.arrivedAt = now;
    moments.payingAt = undefined;
    moments.packedAt = undefined;
    moments.pressed.clear();
  }
  if (before.clock.kind !== "closing" && after.clock.kind === "closing") {
    moments.closedAt = now;
  }
}

// A sound still to come, on the game clock, so it waits through a pause like the drawing does.
export type Cue = { readonly id: EffectId; readonly variant?: Variant; readonly at: number };

// A cue this much behind its time is dropped, so nothing comes late in a heap.
const LATE_MS = 500;
// The next customer says hello once they are there, after the last one's goodbye.
const HELLO_MS = WALK_MS + 150;

export const helloCue = ({ customer }: Shift, now: number): Cue => ({
  id: "hello",
  variant: customer.regular,
  at: now + HELLO_MS,
});

// The cues still to come after a change of the shift. The answers to a tap (`right`, `again`,
// `money`) play with the tap itself.
export function cuesAfter(
  pending: ReadonlyArray<Cue>,
  before: Shift,
  after: Shift,
  now: number,
  // A cake gets a tier with each customer served, up to three.
  cake = false,
): Array<Cue> {
  const arrived = isNewCustomer(before, after);
  const left = wentAway(before, after);
  const paid = before.customer.phase === "asking" && after.customer.phase === "paying";
  // What was to come for a customer who has paid or gone is no longer said.
  const cues = left || paid ? pending.filter(({ id }) => id === "close") : [...pending];
  const cue = (id: EffectId, delay: number, variant?: Variant) =>
    cues.push({ id, at: now + delay, ...(variant !== undefined && { variant }) });

  // One after the other: the answer, the bag that Oyen pushes, the note that is held out.
  if (paid) {
    cue("bag", 200);
    cue("coin", 450);
    // Now and then only. The regulars come in threes, so every fourth is not always the same one.
    if (before.index % 4 === 2) {
      cue("meow", 700);
    }
  }
  if (left) {
    // Only one still waiting can give up. The goodbye follows the money.
    if (isWaiting(before.customer)) {
      cue("leave", 0);
    } else {
      cue("bye", 400, before.customer.regular);
    }
  }
  // Once, for whoever gave up in the other queue.
  const gaveUp = before.queues?.fronts.some((front, queue) => {
    const next = after.queues?.fronts[queue];
    return front && next && next.index !== front.index;
  });
  if (gaveUp) {
    cue("leave", 0);
  }
  if (cake && after.served > before.served && after.served <= 3) {
    cue("tier", 0, after.served - 1);
  }
  if (arrived) {
    cues.push(helloCue(after, now));
  }
  // The guide of the first customer is there already, so she does not come in.
  if (!isHelping(before.customer) && isHelping(after.customer) && !isGuiding(after, "open")) {
    cue("nenek", 400);
  }
  if (guideCame(before, after)) {
    cue("nenek", 400);
  }
  if (before.customer.phase !== "change" && after.customer.phase === "change") {
    if (isGuiding(after, "open")) {
      cue("nenek", TAKE_MS + 400);
    }
  }
  if (before.clock.kind !== "closing" && after.clock.kind === "closing") {
    cue("close", 0);
  }
  return cues;
}

export function dueCues(cues: ReadonlyArray<Cue>, time: number) {
  return {
    due: cues.filter(({ at }) => at <= time && time - at < LATE_MS),
    pending: cues.filter(({ at }) => at > time),
  };
}

const fronts = ({ queues }: Shift) => queues?.fronts.map((front) => front?.index).join();

// A tap can come before a late timer. It was meant for the customer on screen, so it is stale
// once the next one is due.
export function beforeTap(shift: Shift, now: number) {
  const next = expire(shift, now).shift;
  // During the choice, also when another one has stepped up to it.
  const stepped = shift.customer.phase === "choosing" && fronts(next) !== fronts(shift);
  return { shift: next, stale: next.index !== shift.index || stepped };
}

// The items of a customer who stepped up come after WALK_MS, also with reduced motion, so a
// double tap on the money never lands on one.
export const isStocked = ({ arrivedAt }: Moments, now: number): boolean =>
  now - arrivedAt >= WALK_MS;

// The money of the last customer lies there, at least while the next one walks up.
export const isPaidShown = ({ departure }: Moments, now: number): boolean =>
  departure !== undefined &&
  departure.served &&
  !departure.changed &&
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
  const step = moments.stepOf?.(shift, moments, now);
  const arrived = still || now - arrivedAt >= WALK_MS;
  const walking = departure?.index === shift.index && now - departure.at >= departure.hold;
  const left = shiftLeft(shift, now);
  const patience = patienceLeft(shift, now);
  return {
    clock: left === null ? null : clockText(left),
    // 100 to 0. Gone as soon as the total is right, and not there yet while the last one takes
    // their change.
    patience:
      patience === null || !arrived || step === "give" || !isWaiting(shift.customer)
        ? null
        : Math.ceil(patience * 100),
    // The customer at the station stands there to speak.
    talking: step === "give" || (arrived && !walking && shift.customer.phase !== "choosing"),
    step,
    queues: moments.line?.hud(shift, now, isHelping(shift.customer) || isGuiding(shift, step)),
    packing: isPacking(shift, moments, now),
    closed: isBoxClosed(moments, now),
    stocked: isStocked(moments, now),
    // The total beside the money.
    paid: departure && isPaidShown(moments, now) ? departure.total : null,
    resultDue: isResultDue(shift, moments, now, still),
  };
}
