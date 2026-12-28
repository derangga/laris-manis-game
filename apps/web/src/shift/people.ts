// Who is on screen at a moment of the shift. Both views of the shift ask this.
import type { Part, Trail } from "../world/basket/queues";
import type { Customer } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { inOut } from "@laris/renderer/easing";
import { present } from "../present";
import { isGuiding } from "./guide";
import { isHelping } from "./help";
import { QUEUE_SIZE } from "./layout";
import type { Layout } from "./layout";
import { GOODBYE_MS, isPacking, isWaiting, WALK_MS } from "./moments";
import type { ChangeStep, Moments } from "./moments";

// The queues by number, as ../world/basket/queues.ts has them, which only its world downloads.
const SIDES_OF = ["left", "right"] as const;

/** A walk under way, and not a place. */
export const isPart = (trail: Trail): trail is Part => Object(trail) === trail;

// From 0 to 1, `duration` after `at`. A frame's time can be a little before the tap's.
export const progress = (time: number, at: number, duration: number) =>
  Math.min(1, Math.max(0, (time - at) / duration));

// How long Nenek takes to come in.
export const NENEK_MS = 300;

// She helps after wrong totals, and guides the first customer.
export const isNenekThere = (shift: Shift, step: ChangeStep | undefined) =>
  isHelping(shift.customer) || isGuiding(shift, step);

export type Person = {
  // Which customer of the shift, counted from 0.
  readonly index: number;
  // The middle of their feet.
  readonly x: number;
  // 1 at the station, smaller in the queue.
  readonly size: number;
  readonly mood: "calm" | "sad" | "happy";
  readonly hands: "none" | "rest" | "pay" | "wave";
  // Arms in front of the counter.
  readonly front: boolean;
  // The same walk as places, for a view that is not flat: from where to where, how far, and how far
  // home after 0:00.
  readonly from: Spot;
  readonly to: Spot;
  readonly walked: number;
  readonly home: number;
  // With two queues, in place of those.
  readonly trail?: Trail;
};

// A number is a place in the queue, the next one first. The queue's length is where they come from
// and go home to.
export type Spot = "station" | "left" | number;

const between = (from: number, to: number, t: number) => from + (to - from) * t;

// How many are seen behind the one at the station. While the shop is full it is a crowd.
export const CROWD = 4;
export const waitingNow = ({ stage, customer }: Shift): number =>
  customer.rush ? CROWD : ((STAGES[stage] as Stage).waiting ?? 2);

// How many of `most` wait. In no-timer mode the shift has a last customer, so the queue gets
// shorter.
export function queued({ index, clock }: Shift, closedAt: number | undefined, most: number) {
  if (closedAt === undefined && clock.kind === "off") {
    return Math.max(0, Math.min(most, clock.limit - index - 1));
  }
  return most;
}

function leaverHands(served: boolean, walked: number): Person["hands"] {
  if (served) {
    return "wave";
  }
  return walked > 0 ? "none" : "rest";
}

function moodOf(customer: Customer): Person["mood"] {
  const { phase, misses, changeMisses } = customer;
  if (phase === "change" && changeMisses > 0) {
    return "sad";
  }
  if (!isWaiting(customer)) {
    return "happy";
  }
  // Also puzzled after a wrong one on the shelf.
  return misses > 0 || (customer.missing?.open && customer.missing.wrong) ? "sad" : "calm";
}

// The hands of the customer at the station, `arrival` from 0 to 1.
function stationHands(
  { phase }: Customer,
  arrival: number,
  step: ChangeStep | undefined,
): Person["hands"] {
  // Behind the counter while the drawer is open.
  if (arrival < 1 || step === "open") {
    return "none";
  }
  return phase === "asking" || step === "take" ? "rest" : "pay";
}

// Who is on screen, back to front. In 2D Nenek takes the place of the queue, and in the village
// there is room for both.
export function peopleOf(
  layout: Layout,
  shift: Shift,
  moments: Moments,
  time: number,
  still: boolean,
  room = false,
): Array<Person> {
  const { index, customer } = shift;
  const { departure, arrivedAt, closedAt } = moments;
  const { feet, front, queue, offstage } = layout;
  // How far a walk that starts at `at` is. With reduced motion it is over at once.
  const walk = (at: number, ms = WALK_MS) =>
    still ? Number(time >= at) : inOut(progress(time, at, ms));
  // Change is taken first, so the next one walks up in the time that is left.
  const taking = departure?.changed && departure.hold < WALK_MS ? departure.hold : 0;
  const arrival = walk(arrivedAt + taking, WALK_MS - taking);
  const step = moments.stepOf?.(shift, moments, time);
  const people: Array<Person> = [];

  const nenekThere = !room && isNenekThere(shift, step);
  const { line } = moments;
  const waiting = nenekThere || line ? 0 : queued(shift, closedAt, queue.length);
  const home = closedAt === undefined ? 0 : walk(closedAt + GOODBYE_MS);
  const places = [...queue, offstage];
  const [first = offstage] = queue;
  for (let place = waiting; place > 0 && home < 1; place--) {
    people.push({
      index: index + place,
      x:
        between(
          present(places[place], "a place in the queue"),
          present(places[place - 1], "a place in the queue"),
          arrival,
        ) +
        (offstage - first) * home,
      size: QUEUE_SIZE,
      mood: "calm",
      hands: closedAt === undefined ? "none" : "wave",
      front: false,
      from: place,
      to: place - 1,
      walked: arrival,
      home,
    });
  }

  if (line && !nenekThere) {
    people.push(...line.people(layout, time));
  }

  // One of two queues whose little patience ends on the way to the station gets there first.
  const coming = departure?.index === index && arrival < 1;
  if (departure && !coming) {
    const walked = walk(departure.at + departure.hold);
    if (walked < 1) {
      people.push({
        index: departure.index,
        // Far enough left to take the raised hand off the screen too.
        x: feet.x - (feet.x + front) * walked,
        size: 1,
        mood: departure.served ? "happy" : "sad",
        // The hand that takes the change lies over the tray, so the screen draws it.
        hands:
          step === "give" || departure.customer.phase === "packing"
            ? "none"
            : leaverHands(departure.served, walked),
        front: true,
        from: "station",
        to: "left",
        walked,
        home: 0,
      });
    }
  }

  // Nobody is at the station during the choice between two queues.
  if ((departure?.index !== index || coming) && customer.phase !== "choosing") {
    const from = line?.from(layout, index) ?? { x: first, size: QUEUE_SIZE };
    people.push({
      index,
      x: between(from.x, feet.x, arrival),
      size: between(from.size, 1, arrival),
      mood: coming ? "sad" : moodOf(customer),
      // Off the counter while the trays lie there.
      // With two queues they come along the counter, their hands on it.
      hands: isPacking(shift, moments, time)
        ? "none"
        : stationHands(customer, line ? 1 : arrival, step),
      front: true,
      from: 0,
      to: "station",
      walked: arrival,
      home: 0,
      // The left front's place is the station.
      ...(line && {
        trail: { from: SIDES_OF[index % 2] ?? "left", to: "left" as const, walked: arrival },
      }),
    });
  }
  return people;
}
