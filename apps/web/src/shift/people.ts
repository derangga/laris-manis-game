// Who is on screen at a moment of the shift.
import type { Part, Trail } from "../world/basket/queues";
import type { Customer } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { inOut } from "@laris/renderer/easing";
import { GOODBYE_MS, isWaiting, WALK_MS } from "./moments";
import type { Moments } from "./moments";

// The queues by number, as ../world/basket/queues.ts has them, which only its world downloads.
const SIDES_OF = ["left", "right"] as const;

/** A walk under way, and not a place. */
export const isPart = (trail: Trail): trail is Part => Object(trail) === trail;

// From 0 to 1, `duration` after `at`. A frame's time can be a little before the tap's.
export const progress = (time: number, at: number, duration: number) =>
  Math.min(1, Math.max(0, (time - at) / duration));

export type Person = {
  // Which customer of the shift, counted from 0.
  readonly index: number;
  readonly mood: "calm" | "sad" | "happy";
  // Who goes home from one of two queues waves.
  readonly waves: boolean;
  // The walk as places: from where to where, and how far.
  readonly from: Spot;
  readonly to: Spot;
  readonly walked: number;
  // With two queues, in place of those.
  readonly trail?: Trail;
};

// A number is a place in the queue, the next one first. The queue's length is where they come from
// and go home to.
export type Spot = "station" | "left" | number;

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

// Everyone at the counter and in the queue. One who leaves the counter is the village's own. `behind`
// is how many places the queue has.
export function peopleOf(
  behind: number,
  shift: Shift,
  moments: Moments,
  time: number,
  still: boolean,
): Array<Person> {
  const { index, customer } = shift;
  const { departure, arrivedAt, closedAt, line } = moments;
  // How far a walk that starts at `at` is. With reduced motion it is over at once.
  const walk = (at: number, ms = WALK_MS) =>
    still ? Number(time >= at) : inOut(progress(time, at, ms));
  // Change is taken first, so the next one walks up in the time that is left.
  const taking = departure?.changed && departure.hold < WALK_MS ? departure.hold : 0;
  const arrival = walk(arrivedAt + taking, WALK_MS - taking);
  const people: Array<Person> = [];

  const waiting = line ? 0 : queued(shift, closedAt, behind);
  const home = closedAt === undefined ? 0 : walk(closedAt + GOODBYE_MS);
  for (let place = waiting; place > 0 && home < 1; place--) {
    people.push({
      index: index + place,
      mood: "calm",
      waves: closedAt !== undefined,
      from: place,
      to: place - 1,
      walked: arrival,
    });
  }

  if (line) {
    people.push(...line.people(time));
  }

  // One of two queues whose little patience ends on the way to the station gets there first.
  const coming = departure?.index === index && arrival < 1;
  // Nobody is at the station during the choice between two queues.
  if ((departure?.index !== index || coming) && customer.phase !== "choosing") {
    people.push({
      index,
      mood: coming ? "sad" : moodOf(customer),
      waves: false,
      from: 0,
      to: "station",
      walked: arrival,
      // The left front's place is the station.
      ...(line && {
        trail: { from: SIDES_OF[index % 2] ?? "left", to: "left" as const, walked: arrival },
      }),
    });
  }
  return people;
}
