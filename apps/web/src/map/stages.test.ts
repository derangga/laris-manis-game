import { WORLD_1 } from "@laris/game/progress";
import type { Progress } from "@laris/game/progress";
import { describe, expect, test } from "bun:test";
import { starNeeds, stagesOf } from "./stages";

const states = (progress: Progress) => stagesOf(progress, WORLD_1).stages.map(({ state }) => state);
const passed = { stars: 1, gold: false } as const;

describe("stagesOf", () => {
  test("an empty save has 1-1 next and the rest locked", () => {
    expect(states({})).toEqual(["next", "locked", "locked", "locked"]);
    expect(stagesOf({}, WORLD_1).current).toBe(0);
  });

  test("one star opens the stage after it", () => {
    expect(states({ "1-1": passed })).toEqual(["played", "next", "locked", "locked"]);
    expect(stagesOf({ "1-1": passed }, WORLD_1).current).toBe(1);
  });

  test("with every stage passed none is next, and the child is at the last one", () => {
    const all = { "1-1": passed, "1-2": passed, "1-3": passed, "1-4": passed };
    expect(states(all)).toEqual(["played", "played", "played", "played"]);
    expect(stagesOf(all, WORLD_1).current).toBe(3);
  });

  test("stars saved further on stay hidden until the child gets there", () => {
    const { stages } = stagesOf({ "1-3": { stars: 3, gold: true } }, WORLD_1);
    expect(stages[2]).toEqual({ stage: "1-3", state: "locked", stars: 0, gold: false });
  });
});

describe("starNeeds", () => {
  test("has the numbers of the stage", () => {
    expect(starNeeds("1-3", undefined).map(({ customers }) => customers)).toEqual([3, 5, 5, 5]);
    expect(starNeeds("1-3", undefined).some(({ done }) => done)).toBe(false);
  });

  test("marks what the player has", () => {
    const done = (best: Parameters<typeof starNeeds>[1]) =>
      starNeeds("1-1", best).map((need) => need.done);
    expect(done({ stars: 2, gold: false })).toEqual([true, true, false, false]);
    expect(done({ stars: 3, gold: true })).toEqual([true, true, true, true]);
  });
});
