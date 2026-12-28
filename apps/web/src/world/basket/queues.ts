// Who stands where with two queues, and how they get there. The one who is served is the scene's
// own, as with one queue. It loads with the world's set.
import { frontPatience } from "@laris/game/queues";
import type { Shift } from "@laris/game/shift";
import { inOut } from "@laris/renderer/easing";
import { m } from "../../paraglide/messages.js";
import type { PlaytestEvent } from "../../playtest/playtest";
import { QUEUE_SIZE } from "../../shift/layout";
import type { Layout } from "../../shift/layout";
import { GOODBYE_MS, WALK_MS } from "../../shift/moments";
import { isPart } from "../../shift/people";
import type { Person } from "../../shift/people";

export const QUEUES = [0, 1] as const;
// By queue, where its front customer stands during the choice.
export const SIDES = ["left", "right"] as const;
// How long one who gave up stands there before walking off.
export const LEAVE_MS = 1500;

// left, right: the two to choose from. other: the front of the other queue while an order is
// solved, and behind: the next one of that queue.
export type Slot = (typeof SIDES)[number] | "other" | "behind";
// The same walks for a view that is not flat, which has its own places on a floor: a slot, a way
// off the screen by one side, "off" for where they come from, or part of the way from one to another.
export type Goal = Slot | "exitLeft" | "exitRight";
export type Part = { readonly from: Trail; readonly to: Goal; readonly walked: number };
export type Trail = Goal | "off" | Part;

// Barely under way from off the screen is still off it.
const setOut = (trail: Trail): Trail => {
  return isPart(trail) && trail.from === "off" && trail.walked < 0.1 ? "off" : trail;
};

// The middle of the feet in a slot, and how the person stands there (design: MinimarketShiftScreen).
export function spotOf({ feet, wide, scene, front, queue, offstage }: Layout, slot: Slot | "off") {
  const last = queue.at(-1) ?? offstage;
  switch (slot) {
    case "left":
      return { x: feet.x, size: 1, front: true };
    case "right":
      return { x: wide ? 246 + front / 2 : scene - front / 2 - 3, size: 1, front: true };
    case "other":
      return { x: last - (wide ? 122 : 84), size: QUEUE_SIZE, front: false };
    case "behind":
      return { x: last, size: QUEUE_SIZE, front: false };
    case "off":
      return { x: offstage, size: QUEUE_SIZE, front: false };
  }
}

// With no timer, the shift has a last customer.
const toCome = ({ clock, queues }: Shift): number =>
  clock.kind === "off" ? clock.limit - (queues?.picked ?? 0) : Infinity;

// Everyone who is not served, by their number, back to front.
function slotsOf(shift: Shift): Map<number, Slot> {
  const slots = new Map<number, Slot>();
  const fronts = shift.queues?.fronts ?? [];
  if (shift.customer.phase === "choosing") {
    for (const queue of QUEUES) {
      const front = fronts[queue];
      if (front) {
        slots.set(front.index, SIDES[queue]);
      }
    }
    return slots;
  }
  const other = fronts.find((front) => front !== null);
  const room = toCome(shift);
  if (other && room > 0) {
    if (room > 1) {
      slots.set(other.index + 2, "behind");
    }
    slots.set(other.index, "other");
  }
  return slots;
}

const between = (from: number, to: number, t: number) => from + (to - from) * t;

// A place on a screen of any size.
type Where = (layout: Layout) => ReturnType<typeof spotOf>;
const at =
  (slot: Slot | "off"): Where =>
  (layout) =>
    spotOf(layout, slot);

type Walk = {
  readonly from: Where;
  readonly to: Where;
  // The same two for a view that is not flat.
  readonly post: Trail;
  readonly goal: Goal;
  at: number;
  // How long it takes.
  readonly ms: number;
  // Where they are bound. sad: they gave up, and wave: they go home. Both are gone for good.
  readonly aim: Slot | "off" | "sad" | "wave";
  // The walk that this one cut short. A view with a floor finishes it, so that nobody stops in the
  // middle of the way of another.
  readonly cut?: Walk;
  // They have not come yet: `from` is off the screen.
  readonly off: boolean;
  // Stepping up behind one who gave up.
  readonly late?: boolean;
};

const unseen = ({ off, at: start }: Walk, now: number) => off && now <= start;

// A floor has the walks further than the flat screen, so a view with one says how long they take.
export type Times = {
  // A walk off the screen.
  readonly exitMs: number;
  // One to a place, by its distance. Without it: WALK_MS, as on the flat screen.
  readonly walkMs?: ((from: Trail, to: Goal) => number) | undefined;
};

// One for each shift. All times are of the game clock. The screen gives the log, which needs a page,
// and the setting for reduced motion.
export function lineUp(
  record: (event: PlaytestEvent) => void,
  motion: { readonly matches: boolean },
  { exitMs, walkMs }: Times = { exitMs: WALK_MS },
) {
  // The last walk of everyone who is not served, by their number.
  const walks = new Map<number, Walk>();
  // The numbers of those who gave up last, and when one did that beside an order.
  let gone: ReadonlyArray<number> = [];
  let beside = -Infinity;
  // Until then the one who was served is still in the aisle of a floor.
  let aisle = -Infinity;

  const duration = (ms = WALK_MS) => (motion.matches ? 0 : ms);
  // How far a walk is, from 0 to 1, as the scene has it.
  const walked = ({ at: start, ms }: Walk, now: number) =>
    motion.matches ? Number(now >= start) : inOut(Math.min(1, Math.max(0, (now - start) / ms)));
  // Where they are at `now`, so that a new walk starts there.
  const where = (walk: Walk, now: number): Where => {
    const t = walked(walk, now);
    if (t <= 0 || t >= 1) {
      return t <= 0 ? walk.from : walk.to;
    }
    const { from, to } = walk;
    return (layout) => {
      const a = from(layout);
      const b = to(layout);
      return {
        x: between(a.x, b.x, t),
        size: between(a.size, b.size, t),
        front: a.front && b.front,
      };
    };
  };
  const trailOf = (walk: Walk, now: number): Trail => {
    const t = walked(walk, now);
    const post = walk.cut ? trailOf(walk.cut, now) : walk.post;
    // Where one comes from off the screen depends on where they go.
    if (t >= 1 || (t <= 0 && post !== "off")) {
      return t >= 1 ? walk.goal : post;
    }
    return { from: post, to: walk.goal, walked: t };
  };
  // Off the screen by the side they are on.
  const exitOf = ({ aim }: Walk): Goal => (aim === "right" ? "exitRight" : "exitLeft");
  // For one who did not give up. On a floor both queues come from the left, so one for the right queue
  // who is still near there goes back, and does not cross the shop.
  const homeOf = (walk: Walk, near: boolean): Goal => (walkMs && near ? "exitLeft" : exitOf(walk));
  const there = (index: number, now: number) => {
    const walk = walks.get(index);
    return !!walk && now - walk.at >= duration(walk.ms);
  };

  // They stand sad where they are, and then walk off by the nearer side, so that the left one does
  // not walk through the right one.
  const giveUp = (index: number, now: number) => {
    const walk = walks.get(index);
    if (!walk || unseen(walk, now)) {
      walks.delete(index);
      return;
    }
    if (walk.aim === "other") {
      beside = now;
    }
    const from = where(walk, now);
    const left = walk.aim === "left";
    walks.set(index, {
      from,
      to: (layout) => ({ ...from(layout), x: left ? -layout.front : layout.offstage }),
      post: walk.post,
      cut: walk,
      goal: exitOf(walk),
      at: now + LEAVE_MS,
      ms: exitMs,
      aim: "sad",
      off: false,
    });
  };

  // At 0:00 they wave where they are, and then go.
  const goHome = (now: number) => {
    // The result does not wait for a longer way, so that one starts earlier.
    const early = motion.matches ? 0 : exitMs - WALK_MS;
    for (const [index, walk] of walks) {
      if (walk.aim === "sad" || walk.aim === "wave") {
        continue;
      }
      if (unseen(walk, now) || (walk.aim === "off" && now >= walk.at + walk.ms)) {
        walks.delete(index);
        continue;
      }
      const from = where(walk, now);
      // On a floor, one who is hardly behind yet comes no further: the one before them stays.
      const stays = !!walkMs && walk.aim === "behind" && now - walk.at < walk.ms / 2;
      walks.set(index, {
        from,
        to: (layout) => {
          const spot = from(layout);
          return { ...spot, x: spot.x + layout.offstage - spotOf(layout, "left").x };
        },
        post: stays ? trailOf(walk, now) : walk.post,
        // A step that has not begun is not taken any more.
        cut: now > walk.at && !stays ? walk : walk.cut,
        goal: walk.aim === "off" ? walk.goal : homeOf(walk, now <= walk.at),
        at: now + GOODBYE_MS - early,
        ms: exitMs,
        aim: "wave",
        off: false,
      });
    }
  };

  // Everyone walks to the slot they have now. Those with none walk off.
  const stepTo = (shift: Shift, now: number, stepped: ReadonlySet<number>) => {
    const slots = slotsOf(shift);
    for (const [index, slot] of slots) {
      const walk = walks.get(index);
      if (walk?.aim !== slot) {
        // The next one steps up once the one who gave up is on the way.
        const late = stepped.has(index % 2);
        // On a floor, one who is still on the way as the one before them gives up gets there first,
        // and does not stand in the middle of the way of another.
        const under = walkMs && late && walk && walk.aim !== "off" && now > walk.at;
        const cut = under ? walk : undefined;
        const start = late ? Math.max(now + LEAVE_MS, cut ? cut.at + cut.ms : 0) : now;
        // One who has not set out, or walked off, comes from where their new place is reached.
        let post: Trail = "off";
        if (cut) {
          post = cut.goal;
        } else if (walk && !(walk.aim === "off" && now >= walk.at + walk.ms)) {
          post = setOut(trailOf(walk, now));
        }
        walks.set(index, {
          from: walk ? where(walk, now) : at("off"),
          to: at(slot),
          post,
          goal: slot,
          // One for the right queue comes along the aisle, so they wait outside until it is free.
          at: slot === "right" && post === "off" ? Math.max(start, aisle) : start,
          ms: walkMs?.(post, slot) ?? WALK_MS,
          ...(cut && { cut }),
          aim: slot,
          off: !walk || unseen(walk, now),
          late,
        });
      }
    }
    for (const [index, walk] of walks) {
      if (slots.has(index) || walk.aim === "off" || walk.aim === "sad" || walk.aim === "wave") {
        continue;
      }
      // The one who is served now is the scene's own.
      const served = shift.customer.phase !== "choosing" && index === shift.index;
      if (served || unseen(walk, now)) {
        walks.delete(index);
      } else {
        walks.set(index, {
          from: where(walk, now),
          to: at("off"),
          post: trailOf(walk, now),
          goal: homeOf(walk, now - walk.at < walk.ms / 2),
          at: now,
          ms: exitMs,
          aim: "off",
          off: false,
        });
      }
    }
  };

  return {
    // `before` is undefined as the shift starts.
    observe(before: Shift | undefined, after: Shift, now: number): void {
      if (before?.customer.phase === "choosing" && after.customer.phase !== "choosing") {
        record({ event: "pick", customer: after.index + 1 });
        // The one picked comes to the station, so one who gave up there does not wait any longer.
        for (const walk of walks.values()) {
          if (walk.aim === "sad") {
            walk.at = Math.min(walk.at, now);
          }
        }
      }
      // The queues whose front customer gave up, and who they are.
      const stepped = new Set<number>();
      const left: Array<number> = [];
      for (const queue of QUEUES) {
        const old = before?.queues?.fronts[queue];
        const next = after.queues?.fronts[queue];
        if (old && next && old.index !== next.index) {
          stepped.add(queue);
          left.push(old.index);
          giveUp(old.index, now);
        }
      }
      if (left.length > 0) {
        gone = left;
      }
      // The one who was served goes out as the choice opens, and is gone one walk later
      // (../../village/things.ts).
      const opens =
        !!before && before.customer.phase !== "choosing" && after.customer.phase === "choosing";
      if (walkMs && opens) {
        aisle = now + duration();
      }
      if (before && before.clock.kind !== "closing" && after.clock.kind === "closing") {
        goHome(now);
      } else {
        stepTo(after, now, stepped);
      }
    },

    // Everyone who is on the way or stands in a slot, back to front.
    people(layout: Layout, now: number) {
      const people: Array<Person> = [];
      for (const [index, walk] of walks) {
        const t = walked(walk, now);
        const { aim } = walk;
        // Walked off.
        if (t >= 1 && (aim === "off" || aim === "sad" || aim === "wave")) {
          continue;
        }
        const { x, size, front } = where(walk, now)(layout);
        let hands: Person["hands"] = front && (aim !== "sad" || t === 0) ? "rest" : "none";
        if (aim === "wave") {
          hands = "wave";
        }
        people.push({
          index,
          x,
          size,
          mood: aim === "sad" ? "sad" : "calm",
          hands,
          front,
          // A view that is not flat reads the trail in place of these.
          ...({ from: 0, to: 0, walked: 1, home: 0 } as const),
          trail: trailOf(walk, now),
        });
      }
      return people.toSorted((a, b) => a.size - b.size || b.x - a.x);
    },

    // Where the one who is served walks from.
    from: (layout: Layout, index: number) => spotOf(layout, SIDES[index % 2] ?? "left"),

    // A front customer can be picked once they are there, also with reduced motion, so a tap
    // meant for something else never picks somebody.
    ready(shift: Shift, queue: 0 | 1, now: number): boolean {
      const front = shift.queues?.fronts[queue];
      const walk = front && walks.get(front.index);
      return !!walk && now - walk.at >= (motion.matches ? WALK_MS : walk.ms);
    },

    // What the DOM shows that changes with time alone. `hidden` while Nenek is there.
    hud(shift: Shift, now: number, hidden: boolean) {
      const slots = slotsOf(shift);
      const fronts = QUEUES.map((queue) => {
        const front = shift.queues?.fronts[queue];
        if (!front) {
          return { level: null, bar: null, waits: false };
        }
        const left = frontPatience(shift, queue, now);
        const level = left === null ? null : Math.ceil(left * 100);
        const here = there(front.index, now);
        return {
          level,
          bar: !hidden && here && slots.has(front.index) ? level : null,
          // Not here yet, while the one before them still is.
          waits: !here && !!walks.get(front.index)?.late,
        };
      });
      return {
        // 100 to 0, by queue. null: no bar, or no patience at all.
        bars: fronts.map(({ bar }) => bar),
        levels: fronts.map(({ level }) => level),
        waits: fronts.map(({ waits }) => waits),
        // "Maaf" of one who left from beside an order.
        sorry:
          !hidden &&
          shift.customer.phase !== "choosing" &&
          now < beside + LEAVE_MS + duration(exitMs),
        gone,
      };
    },

    // The people of both queues who are not served, for the music: the front of each and one
    // behind each.
    waiting: (shift: Shift): number =>
      Math.min(shift.customer.phase === "choosing" ? 4 : 3, toCome(shift)),

    // On the receipt while nobody is served: there is no sum, and no box to type in. It says
    // nothing once both have gone home.
    receipt({ customer, queues }: Shift) {
      if (customer.phase !== "choosing") {
        return undefined;
      }
      const open = !!queues?.fronts.some(Boolean);
      return {
        sum: open ? m.who_first() : "",
        label: open ? m.pick_queue() : "",
        typed: undefined,
        state: "typing" as const,
      };
    },

    // For the dev panel, the queue to pick: the urgent one, with less patience, or the other.
    toPick(shift: Shift, urgently: boolean): 0 | 1 {
      const [sooner = 0, later = 0] = (shift.queues?.fronts ?? []).map((front) => {
        const meter = front?.meter;
        return meter?.kind === "half" ? meter.endsAt : (meter?.left ?? Infinity);
      });
      const urgent = later < sooner ? 1 : 0;
      if (urgently) {
        return urgent;
      }
      return urgent === 0 ? 1 : 0;
    },
  };
}

export type Line = ReturnType<typeof lineUp>;
