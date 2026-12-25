import { nenek } from "@laris/art/nenek";
import { toTile } from "@laris/art/tile";
import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import { expire, start, stopTimer } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { layoutFor, QUEUE_SIZE } from "./layout";
import { beforeTap, GOODBYE_MS, hudOf, observe, WALK_MS } from "./moments";
import type { Moments } from "./moments";
import { peopleOf } from "./people";
import { createScene } from "./scene";
import { warung } from "../world/warung";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;
const layout = layoutFor(640, 360, 2);
const { feet, offstage } = layout;
const [near = 0, far = 0] = layout.queue;
const queue = [near, far] as const;
const { tiles } = createScene(layout, warung, "1-1");

// Plays `shift` on to `now`, noting it as the screen does.
function game(stage: StageId, timer = true) {
  let shift = start(stage, { ...options, timer }, 42, 0);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
  const to = (next: Shift, now: number) => {
    observe(moments, shift, next, now);
    shift = next;
  };
  return {
    moments,
    shift: () => shift,
    to,
    expire: (now: number) => to(expire(shift, now).shift, now),
    // Serves the customer at the station.
    serve(now: number) {
      to({ ...shift, customer: { ...shift.customer, phase: "paying" } }, now);
      const result = apply(shift, "money", { kind: "takeMoney" }, now);
      if (!result.ok) {
        throw new Error(result.error);
      }
      to(result.value.shift, now);
    },
    people: (now: number, still = false) => peopleOf(layout, shift, moments, now, still),
  };
}

const seen = (people: ReturnType<typeof peopleOf>) =>
  people.map(({ index, x, hands }) => [index, x, hands]);

describe("peopleOf", () => {
  test("has nobody waiting while Nenek guides the first customer", () => {
    const shift = start("1-1", { ...options, guided: true }, 42, 0);
    const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
    expect(peopleOf(layout, shift, moments, WALK_MS, false)).toHaveLength(1);
  });

  test("has one at the station and two waiting, who cannot be served yet", () => {
    const { people } = game("1-1");
    expect(seen(people(WALK_MS))).toEqual([
      [2, queue[1], "none"],
      [1, queue[0], "none"],
      [0, feet.x, "rest"],
    ]);
    expect(people(WALK_MS)[0]!.size).toBe(QUEUE_SIZE);
  });

  test("lets the first customer step up from the queue, and then gives their items", () => {
    const g = game("1-1");
    expect(g.people(0).at(-1)).toMatchObject({ index: 0, x: queue[0], hands: "none" });
    expect(hudOf(g.shift(), g.moments, WALK_MS - 1, false)).toMatchObject({ stocked: false });
    expect(hudOf(g.shift(), g.moments, WALK_MS, false)).toMatchObject({ stocked: true });
  });

  test("waves, then walks off while the queue moves up", () => {
    const g = game("1-1");
    g.serve(1000);
    expect(g.people(1000).at(-1)).toMatchObject({ index: 0, x: feet.x, hands: "wave" });
    // The next one comes as the wave ends.
    g.expire(3000);
    expect(seen(g.people(3000))).toEqual([
      [3, offstage, "none"],
      [2, queue[1], "none"],
      [0, feet.x, "wave"],
      [1, queue[0], "none"],
    ]);
    expect(seen(g.people(3000 + WALK_MS))).toEqual([
      [3, queue[1], "none"],
      [2, queue[0], "none"],
      [1, feet.x, "rest"],
    ]);
  });

  test("steps up at once in 1-3, while the last one still walks away", () => {
    const g = game("1-3");
    g.serve(1000);
    g.expire(1000);
    expect(g.shift().index).toBe(1);
    const walking = g.people(1000 + WALK_MS / 2);
    expect(walking.find(({ index }) => index === 0)!.x).toBeLessThan(feet.x);
    expect(walking.at(-1)!.index).toBe(1);
  });

  test("lets a customer give up without a wave", () => {
    const g = game("1-1");
    g.expire(46_000);
    expect(g.people(46_000).at(-1)).toMatchObject({ index: 0, mood: "sad", hands: "rest" });
    expect(hudOf(g.shift(), g.moments, 46_000, false)).toMatchObject({
      patience: null,
      talking: true,
      paid: null,
    });
  });

  test("sends the queue home at closing time", () => {
    const g = game("1-1");
    g.expire(120_000);
    const at = (now: number) => g.people(now).filter(({ front }) => !front);
    expect(at(120_000).map(({ hands }) => hands)).toEqual(["wave", "wave"]);
    expect(at(120_000 + GOODBYE_MS + WALK_MS / 2)[0]!.x).toBeGreaterThan(queue[1]);
    expect(at(120_000 + GOODBYE_MS + WALK_MS)).toEqual([]);
  });

  test("appears and disappears without walking with reduced motion", () => {
    const g = game("1-3");
    g.serve(1000);
    g.expire(1000);
    expect(seen(g.people(1000, true))).toEqual([
      [3, queue[1], "none"],
      [2, queue[0], "none"],
      [1, feet.x, "rest"],
    ]);
  });

  test("ends right after many deadlines at once", () => {
    const g = game("1-3");
    g.expire(10 * 60_000);
    const later = 10 * 60_000 + GOODBYE_MS + WALK_MS;
    // Everyone who came has given up or gone home.
    expect(g.people(later).filter(({ front }) => !front)).toEqual([]);
    expect(hudOf(g.shift(), g.moments, later, false)).toMatchObject({ clock: "0:00" });
  });

  test("shortens the queue near the last customer of a shift with no timer", () => {
    const g = game("1-3", false);
    for (let now = 0; g.shift().index < 5; now += 1000) {
      g.serve(now);
      g.expire(now);
    }
    // 7 customers: the target and two more.
    expect(g.people(60_000).map(({ index }) => index)).toEqual([6, 5]);
  });
});

describe("a crowd", () => {
  const crowd = layoutFor(640, 360, 2, 4);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
  const waiting = (shift: Shift) =>
    peopleOf(crowd, shift, moments, WALK_MS, false).filter(({ front }) => !front);

  test("has four waiting, the next one in front", () => {
    const people = waiting(start("2-4", options, 42, 0));
    expect(people.map(({ index, x }) => [index, x])).toEqual(
      [4, 3, 2, 1].map((index) => [index, crowd.queue[index - 1]!]),
    );
  });

  test("shortens near the last customer of a shift with no timer", () => {
    const shift = start("2-4", { ...options, timer: false }, 42, 0);
    // 8 customers: the target and two more.
    expect(waiting({ ...shift, index: 5 })).toHaveLength(2);
  });
});

describe("Nenek", () => {
  const nenekTile = JSON.stringify(toTile(nenek));
  const draw = (g: ReturnType<typeof game>, now: number, still = false) =>
    createScene(layoutFor(640, 360, g.shift().customer.items.length), warung, "1-1")
      .frame(g.shift(), g.moments, now, still)
      .find((sprite) => JSON.stringify(sprite.tile) === nenekTile);
  const miss = (g: ReturnType<typeof game>, misses: number, now: number) =>
    g.to({ ...g.shift(), customer: { ...g.shift().customer, misses } }, now);

  test("comes in at the second miss in place of the queue, and leaves for the right total", () => {
    const g = game("1-1");
    miss(g, 1, 1000);
    expect(draw(g, 1000)).toBeUndefined();
    expect(g.people(1000)).toHaveLength(3);
    miss(g, 2, 2000);
    expect(g.people(2000).map(({ index }) => index)).toEqual([0]);
    expect(draw(g, 2000)!.x).toBeGreaterThan(layout.scene);
    expect(draw(g, 3000)!.x).toBe(layout.nenek.x);
    // A further miss does not bring her in again.
    miss(g, 3, 4000);
    expect(draw(g, 4000)!.x).toBe(layout.nenek.x);
    g.to({ ...g.shift(), customer: { ...g.shift().customer, phase: "paying" } }, 5000);
    expect(draw(g, 5000)).toBeUndefined();
    expect(g.people(5000)).toHaveLength(3);
  });

  test("is simply there with reduced motion", () => {
    const g = game("1-1");
    miss(g, 2, 2000);
    expect(draw(g, 2000, true)!.x).toBe(layout.nenek.x);
  });

  test("leaves with a customer who gives up, and comes in again for the next one", () => {
    const g = game("1-3");
    miss(g, 2, 1000);
    g.expire(36_000);
    expect(g.shift().index).toBe(1);
    expect(draw(g, 36_000)).toBeUndefined();
    miss(g, 2, 40_000);
    expect(draw(g, 40_000)!.x).toBeGreaterThan(layout.scene);
  });
});

describe("hudOf", () => {
  test("counts down, and drops the patience bar for the right total", () => {
    const g = game("1-1");
    expect(hudOf(g.shift(), g.moments, WALK_MS, false)).toMatchObject({
      clock: "2:00",
      patience: 99,
    });
    g.to({ ...g.shift(), customer: { ...g.shift().customer, phase: "paying" } }, 1000);
    expect(hudOf(g.shift(), g.moments, 61_000, false)).toMatchObject({
      clock: "0:59",
      patience: null,
    });
  });

  test("hides the clock and patience once the timer stops", () => {
    const g = game("1-1");
    g.to(stopTimer(g.shift(), 5000), 5000);
    expect(hudOf(g.shift(), g.moments, 5000, false)).toMatchObject({
      clock: null,
      patience: null,
    });
  });
});

describe("beforeTap", () => {
  test("drops a tap when the next customer is already due", () => {
    const shift = start("1-3", options, 42, 0);
    expect(beforeTap(shift, 35_000)).toEqual({ shift, stale: false });
    // Gave up, and in 1-3 the next one is there at once.
    expect(beforeTap(shift, 36_000)).toMatchObject({ shift: { index: 1 }, stale: true });
  });
});

describe("the items and the result", () => {
  test.each([false, true])("gives the next items after the walk, reduced motion %p", (still) => {
    const g = game("1-3");
    expect(hudOf(g.shift(), g.moments, WALK_MS, still).stocked).toBe(true);
    g.serve(1000);
    g.expire(1000);
    expect(hudOf(g.shift(), g.moments, 1000 + WALK_MS - 1, still).stocked).toBe(false);
    expect(hudOf(g.shift(), g.moments, 1000 + WALK_MS, still).stocked).toBe(true);
  });

  test("waits for the queue to go home, with nobody at the station", () => {
    const g = game("1-1");
    g.expire(119_000);
    g.serve(119_000);
    g.expire(120_000);
    const due = (now: number) => hudOf(g.shift(), g.moments, now, false).resultDue;
    expect(due(120_000 + GOODBYE_MS)).toBe(false);
    expect(due(120_000 + GOODBYE_MS + WALK_MS)).toBe(true);
  });

  test("waits for the last customer to walk off", () => {
    const g = game("1-1", false);
    for (let now = 0; g.shift().index < 5; now += 3000) {
      g.serve(now);
      g.expire(now + 2000);
    }
    g.serve(30_000);
    const due = (now: number) => hudOf(g.shift(), g.moments, now, false).resultDue;
    expect(due(30_000 + GOODBYE_MS)).toBe(false);
    expect(due(30_000 + GOODBYE_MS + WALK_MS)).toBe(true);
  });
});

describe("createScene", () => {
  const scene = createScene(layout, warung, "1-1");

  test("draws only tiles that are in the atlas, with one target for each item", () => {
    const g = game("1-1");
    const sprites = scene.frame(g.shift(), g.moments, 1000, false);
    expect(sprites.every((sprite) => tiles.includes(sprite.tile))).toBe(true);
    expect(scene.targets.items).toHaveLength(2);
  });

  test("leaves the counter empty after the last goodbye", () => {
    const g = game("1-1", false);
    for (let now = 0; g.shift().index < 5; now += 3000) {
      g.serve(now);
      g.expire(now + 2000);
    }
    const counter = scene.frame(g.shift(), g.moments, 30_000, true).length;
    g.serve(30_000);
    const sprites = scene.frame(g.shift(), g.moments, 30_000 + GOODBYE_MS, true);
    // No customer, items or bag.
    expect(sprites.length).toBeLessThan(counter - 10);
  });
});
