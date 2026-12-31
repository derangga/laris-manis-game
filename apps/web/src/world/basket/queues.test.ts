import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import "@laris/game/basket";
import { expire, nextDeadline, start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { PlaytestEvent } from "../../playtest/playtest";
import { layoutFor } from "../../shift/layout";
import { beforeTap, cuesAfter, observe, WALK_MS } from "../../shift/moments";
import type { Moments } from "../../shift/moments";
import { isPart, peopleOf } from "../../shift/people";
import { LEAVE_MS, lineUp } from "./queues";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;
const layout = layoutFor(640, 360, 2);

// Plays 4-3 as the screen does.
function game() {
  let shift = start("4-3", options, 42, 0);
  const log: Array<PlaytestEvent> = [];
  const line = lineUp((event) => log.push(event), { matches: false }, { exitMs: WALK_MS });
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
    // By their number: where each one stands, or walks to.
    people: (now: number) =>
      peopleOf(layout.behind, shift, moments, now, false)
        .toSorted((a, b) => a.index - b.index)
        .map(({ index, trail, mood }) => [index, trail && isPart(trail) ? trail.to : trail, mood]),
  };
}

describe("two queues on screen", () => {
  test("has both fronts to choose from, who can be picked once they are there", () => {
    const { people, line, shift } = game();
    expect(people(WALK_MS)).toEqual([
      [0, "left", "calm"],
      [1, "right", "calm"],
    ]);
    expect(line.ready(shift(), 0, WALK_MS - 1)).toBe(false);
    expect(line.ready(shift(), 0, WALK_MS)).toBe(true);
  });

  test("brings the picked one to the station, also from the right", () => {
    const { people, pick, log } = game();
    expect(pick(1, 1000)).toEqual(["hello"]);
    expect(log).toEqual([{ event: "pick", customer: 2 }]);
    // The picked one comes to the station, which is the left front's place.
    expect(people(1000 + WALK_MS)).toEqual([
      [0, "other", "calm"],
      [1, "left", "calm"],
      [2, "behind", "calm"],
    ]);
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
    expect(people(due + LEAVE_MS)).toContainEqual([1, "other", "sad"]);
    expect(people(due + LEAVE_MS)).toContainEqual([3, "behind", "calm"]);
    expect(people(due + LEAVE_MS + WALK_MS)).toContainEqual([3, "other", "calm"]);
    expect(people(due + LEAVE_MS + WALK_MS).map(([index]) => index)).not.toContain(1);
  });

  test("takes no tap for a choice that changed under it", () => {
    const { shift } = game();
    const due = nextDeadline(shift()) ?? 0;
    expect(beforeTap(shift(), due)).toMatchObject({ stale: true });
  });
});
