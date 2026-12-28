import { describe, expect, test } from "bun:test";
import { apply, DRAWER } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { changeDue, currentLine } from "@laris/game/customer";
import { money } from "@laris/game/money";
import "@laris/game/basket";
import { expire, isOver, nextDeadline, start, stopTimer } from "@laris/game/shift";
import type { Seat, Shift } from "@laris/game/shift";
import type { PlaytestEvent } from "../../playtest/playtest";
import { layoutFor } from "../../shift/layout";
import { beforeTap, cuesAfter, observe, WALK_MS } from "../../shift/moments";
import type { Moments } from "../../shift/moments";
import { peopleOf } from "../../shift/people";
import { MINIMARKET } from "../../village/minimarket-place";
import { walkMsOf } from "../../village/places";
import { LEAVE_MS, lineUp } from "./queues";
import type { Times } from "./queues";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;
const layout = layoutFor(640, 360, 2);

// Plays 4-3 as the screen does.
function game() {
  let shift = start("4-3", options, 42, 0);
  const log: Array<PlaytestEvent> = [];
  const line = lineUp((event) => log.push(event), { matches: false });
  const moments: Moments = { pressed: new Map(), arrivedAt: 0, line };
  line.observe(undefined, shift, 0);
  const to = (next: Shift, now: number) => {
    observe(moments, shift, next, now);
    const cues = cuesAfter([], shift, next, now);
    shift = next;
    return cues.map(({ id }) => id);
  };
  return {
    line,
    log,
    shift: () => shift,
    to,
    pick(queue: 0 | 1, now: number) {
      const result = apply(shift, "items", { kind: "pickQueue", queue }, now);
      if (!result.ok) {
        throw new Error(result.error);
      }
      return to(result.value.shift, now);
    },
    people: (now: number) =>
      peopleOf(layout, shift, moments, now, false).map(({ index, x, mood }) => [
        index,
        Math.round(x),
        mood,
      ]),
  };
}

const [behind = 0, end = 0] = layout.queue;

describe("two queues on screen", () => {
  test("has both fronts to choose from, who can be picked once they are there", () => {
    const { people, line, shift } = game();
    expect(people(WALK_MS)).toEqual([
      [1, Math.round(layout.scene - layout.front / 2 - 3), "calm"],
      [0, Math.round(layout.feet.x), "calm"],
    ]);
    expect(line.ready(shift(), 0, WALK_MS - 1)).toBe(false);
    expect(line.ready(shift(), 0, WALK_MS)).toBe(true);
  });

  test("brings the picked one to the station, also from the right", () => {
    const { people, pick, log } = game();
    expect(pick(1, 1000)).toEqual(["hello"]);
    expect(log).toEqual([{ event: "pick", customer: 2 }]);
    expect(people(1000 + WALK_MS)).toEqual([
      [2, Math.round(end), "calm"],
      [0, Math.round(end - 84), "calm"],
      [1, Math.round(layout.feet.x), "calm"],
    ]);
    expect(behind).toBeLessThan(end);
  });

  test("lets the other one give up, once, while the order goes on", () => {
    const { people, pick, shift, to } = game();
    pick(0, 1000);
    // The other queue waits at half speed, so it gives up after the served one would.
    const served = shift();
    const later = { ...served, wait: { kind: "stopped", left: 1000 } } as const;
    const due = nextDeadline(later) ?? 0;
    to(later, 2000);
    expect(to(expire(later, due).shift, due)).toEqual(["leave"]);
    expect(shift().index).toBe(served.index);
    // Sad where they stood, and the next one waits for them to be on the way.
    expect(people(due + LEAVE_MS)).toContainEqual([1, Math.round(end - 84), "sad"]);
    expect(people(due + LEAVE_MS)).toContainEqual([3, Math.round(end), "calm"]);
    expect(people(due + LEAVE_MS + WALK_MS)).toContainEqual([3, Math.round(end - 84), "calm"]);
    expect(people(due + LEAVE_MS + WALK_MS).map(([index]) => index)).not.toContain(1);
  });

  test("takes no tap for a choice that changed under it", () => {
    const { shift } = game();
    const due = nextDeadline(shift()) ?? 0;
    expect(beforeTap(shift(), due)).toMatchObject({ stale: true });
  });
});

const STEP = 50;

// A repeatable random number from 0 to 1.
function dice(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

// The next thing a player does to get on with the order.
function move(shift: Shift): [Seat, Action] {
  const { customer } = shift;
  if (customer.phase === "paying") {
    return ["money", { kind: "takeMoney" }];
  }
  if (customer.phase === "change") {
    let left: number = changeDue(customer);
    const pieces = DRAWER.toReversed().flatMap((piece) => {
      const count = Math.floor(left / piece);
      left -= count * piece;
      return Array.from({ length: count }, () => piece);
    });
    return ["money", { kind: "giveChange", pieces }];
  }
  const hidden = customer.items.findIndex((item) => !item.revealed);
  return hidden >= 0
    ? ["items", { kind: "reveal", item: hidden }]
    : ["money", { kind: "enterTotal", amount: money(currentLine(customer).answer) }];
}

// Brings a front customer's meter to its end soon, so that giving up meets every movement.
function hurry(shift: Shift, queue: 0 | 1, endsAt: number): Shift {
  const { queues } = shift;
  const fronts = queues?.fronts.map((front, side) =>
    side === queue && front?.meter.kind === "half"
      ? { ...front, meter: { ...front.meter, endsAt } }
      : front,
  );
  const [left = null, right = null] = fronts ?? [];
  return queues ? { ...shift, queues: { ...queues, fronts: [left, right] } } : shift;
}

// One shift with random picks, waits, 0:00 and the timer switched off, looked at each 50 ms.
function wander(seed: number, times?: Times) {
  const random = dice(seed);
  let shift = start("4-3", options, seed, 0);
  const line = lineUp(() => {}, { matches: false }, times);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0, line };
  line.observe(undefined, shift, 0);
  // The longest walk, at the steepest part of its easing.
  const most = ((layout.offstage + layout.front) * 1.5 * STEP) / WALK_MS;
  const off = ({ x, size }: { x: number; size: number }, slack: number) =>
    x + (layout.front * size) / 2 <= slack || x - (layout.front * size) / 2 >= layout.scene - slack;
  let seen = new Map<number, ReturnType<typeof peopleOf>[number]>();
  const problems: Array<string> = [];
  let wake = 0;
  // Mostly quick, so that an order ends while somebody is still on the way.
  const pause = () => (random() < 0.05 ? 20_000 + random() * 60_000 : random() * 1500);
  for (let now = 0; now < 600_000; now += STEP) {
    const before = shift;
    let next = expire(shift, now).shift;
    const gaveUp = next.queues?.fronts.some((front, queue) => {
      const old = shift.queues?.fronts[queue];
      return front && old && front.index !== old.index;
    });
    if (gaveUp && random() < 0.6) {
      wake = now + random() * 2000;
      // 0:00 while they still leave.
      if (random() < 0.3 && next.clock.kind === "running") {
        next = { ...next, clock: { kind: "running", endsAt: now + random() * 2000 } };
      }
    }
    if (random() < 0.01) {
      const endsAt = now + STEP + Math.floor(random() * 1500);
      next = hurry(next, random() < 0.5 ? 0 : 1, endsAt);
      // Both at the same moment, now and then.
      next = random() < 0.2 ? hurry(hurry(next, 0, endsAt), 1, endsAt) : next;
    }
    if (random() < 0.00005) {
      next = stopTimer(next, now);
    }
    if (next !== shift) {
      observe(moments, shift, next, now);
      shift = next;
    }
    if (now >= wake && !isOver(shift)) {
      const queue = random() < 0.5 ? 0 : 1;
      let action: [Seat, Action] | undefined;
      if (shift.customer.phase === "choosing") {
        action = line.ready(shift, queue, now)
          ? ["items", { kind: "pickQueue", queue }]
          : undefined;
      } else if (shift.customer.phase !== "leaving" && shift.customer.phase !== "gaveUp") {
        action = move(shift);
      }
      const result = action && apply(shift, ...action, now);
      if (result?.ok) {
        observe(moments, shift, result.value.shift, now);
        shift = result.value.shift;
        wake = now + pause();
      }
    }
    const people = peopleOf(layout, shift, moments, now, false);
    const here = new Map(people.map((person) => [person.index, person]));
    const say = (what: string, index: number) =>
      problems.push(`seed ${seed} at ${now} (${before.customer.phase}): ${index} ${what}`);
    if (here.size !== people.length) {
      say("is there twice", -1);
    }
    for (const [index, person] of here) {
      const last = seen.get(index);
      if (!last && !off(person, 0)) {
        say(`appeared at ${person.x}`, index);
      }
      if (last && Math.abs(person.x - last.x) > most) {
        say(`jumped from ${last.x} to ${person.x}`, index);
      }
    }
    for (const [index, person] of seen) {
      if (!here.has(index) && !off(person, most / 2)) {
        say(`vanished at ${person.x}`, index);
      }
    }
    seen = here;
    if (isOver(shift) && now > wake + 10_000) {
      break;
    }
  }
  return problems;
}

test.each([
  ["the flat screen", undefined],
  // Its own times, of a floor: longer to a place, and the right one waits for the aisle.
  ["3D", { exitMs: 1200, walkMs: walkMsOf(MINIMARKET.queues!) }],
])("nobody jumps, appears or vanishes over random shifts, with the walks of %s", (_, times) => {
  const problems = Array.from({ length: 150 }, (_, i) => wander(i + 1, times)).flat();
  expect(problems.slice(0, 5)).toEqual([]);
});
