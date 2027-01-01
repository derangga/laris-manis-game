import { expect, test } from "bun:test";
import {
  earnsBadge,
  gate,
  hasBadge,
  merge,
  newestWorld,
  openStages,
  outcome,
  raises,
  WORLD_1,
  WORLD_2,
  WORLD_3,
  WORLD_4,
  WORLD_5,
  WORLD_6,
  worldStars,
} from "./progress";
import type { Progress, World } from "./progress";
import { start } from "./shift";
import type { ShiftOptions } from "./shift";
import type { StageId } from "./stages";

const options: ShiftOptions = { players: "solo", timer: true, patient: false, guided: false };

const scored = (stage: StageId, served: number, wrongFirstTries: number) => {
  const { stars, gold } = outcome({ ...start(stage, options, 1, 0), served, wrongFirstTries });
  return [stars, gold];
};

// 1-3 has a minimum of 3 and a target of 5.
const ROWS = [
  ["failed: one below the minimum", 2, 0, 0, false],
  ["1 star: exactly the minimum", 3, 0, 1, false],
  ["1 star: one below the target", 4, 0, 1, false],
  ["2 stars: exactly the target, two wrong first tries", 5, 2, 2, false],
  ["3 stars: exactly the target, one wrong first try", 5, 1, 3, false],
  ["gold star: 3 stars and no mistakes", 5, 0, 3, true],
] as const;

for (const [name, served, wrong, stars, gold] of ROWS) {
  test(name, () => {
    expect(scored("1-3", served, wrong)).toEqual([stars, gold]);
  });
}

test("the minimum and target are those of the stage", () => {
  expect([1, 2, 3, 4].map((served) => scored("1-1", served, 0)[0])).toEqual([0, 1, 1, 3]);
});

test("the outcome carries the counts of the shift", () => {
  const shift = { ...start("1-1", options, 1, 0), served: 4, wrongFirstTries: 2 };
  expect(outcome(shift)).toEqual({ served: 4, wrongFirstTries: 2, stars: 2, gold: false });
});

const one = { stars: 1, gold: false } as const;
const two = { stars: 2, gold: false } as const;
const gold = { stars: 3, gold: true } as const;

test("a stage opens after the one before it, and 1-1 is always open", () => {
  expect(openStages({})).toEqual(["1-1"]);
  expect(openStages({ "1-1": one })).toEqual(["1-1", "1-2"]);
  expect(openStages({ "1-1": one, "1-2": one, "1-3": one })).toEqual(["1-1", "1-2", "1-3", "1-4"]);
  expect(openStages({ "1-1": one, "1-2": one, "1-3": one, "1-4": one })).toHaveLength(4);
});

test("stars saved further on do not let a child skip ahead", () => {
  const progress: Progress = { "1-1": one, "1-3": gold, "1-4": gold };
  expect(openStages(progress)).toEqual(["1-1", "1-2"]);
  expect(worldStars(progress, WORLD_1)).toBe(1);
  expect(gate(progress, WORLD_1)).toBe("locked");
});

test("the gate needs 6 stars and a passed boss", () => {
  expect(gate({}, WORLD_1)).toBe("locked");
  expect(gate({ "1-1": two, "1-2": one, "1-3": one, "1-4": one }, WORLD_1)).toBe("locked");
  expect(gate({ "1-1": gold, "1-2": gold }, WORLD_1)).toBe("bossNotPassed");
  expect(gate({ "1-1": two, "1-2": one, "1-3": one, "1-4": two }, WORLD_1)).toBe("open");
});

test("merge keeps the best of each stage, in any order and any number of times", () => {
  const a: Progress = { "1-1": gold, "1-2": one };
  const b: Progress = { "1-1": two, "1-2": two, "1-3": one };
  const best: Progress = { "1-1": gold, "1-2": two, "1-3": one };
  expect(merge(a, b)).toEqual(best);
  expect(merge(b, a)).toEqual(best);
  expect(merge(merge(a, b), b)).toEqual(best);
  expect(merge(best, best)).toEqual(best);
  expect(merge({}, a)).toEqual(a);
});

test("raises gives the results that a merge would keep from the first, and no others", () => {
  const a: Progress = {
    "1-1": { stars: 2, gold: false },
    "1-2": { stars: 3, gold: true },
    "1-3": { stars: 1, gold: false },
    "1-4": { stars: 2, gold: false },
  };
  const b: Progress = {
    "1-1": { stars: 2, gold: false },
    "1-2": { stars: 3, gold: false },
    "1-3": { stars: 3, gold: false },
    "2-1": { stars: 1, gold: false },
  };
  expect(Object.keys(raises(a, b))).toEqual(["1-2", "1-4"]);
  expect(raises(a, merge(a, b))).toEqual({});
});

const three = { stars: 3, gold: false } as const;
const allThree: Progress = { "1-1": three, "1-2": gold, "1-3": three, "1-4": three };

test("the badge needs 3 stars on every stage", () => {
  expect(hasBadge({}, WORLD_1)).toBe(false);
  expect(hasBadge({ "1-1": three, "1-2": three, "1-3": three }, WORLD_1)).toBe(false);
  expect(hasBadge({ ...allThree, "1-4": two }, WORLD_1)).toBe(false);
  expect(hasBadge(allThree, WORLD_1)).toBe(true);
  expect(hasBadge({ "1-1": gold, "1-2": gold, "1-3": gold, "1-4": gold }, WORLD_1)).toBe(true);
});

test("a stage saved out of order from co-op counts for the badge", () => {
  const before: Progress = { "1-1": three, "1-3": three, "1-4": gold };
  expect(hasBadge(before, WORLD_1)).toBe(false);
  expect(hasBadge(merge(before, { "1-2": three }), WORLD_1)).toBe(true);
});

test("playing the last stage again does not earn the badge again", () => {
  const before: Progress = { ...allThree, "1-4": two };
  const after = merge(before, { "1-4": three });
  expect([hasBadge(before, WORLD_1), hasBadge(after, WORLD_1)]).toEqual([false, true]);
  // A worse replay keeps the best, so it was already true before the next shift.
  expect(hasBadge(merge(after, { "1-4": one }), WORLD_1)).toBe(true);
});

test("only the shift that completes the four stages earns the badge", () => {
  const perfect = { served: 5, wrongFirstTries: 0, stars: 3, gold: true } as const;
  const passed = { ...perfect, stars: 2, gold: false } as const;
  const failed = { ...perfect, stars: 0, gold: false } as const;
  const before: Progress = { ...allThree, "1-2": two };
  expect(earnsBadge(before, "1-2", perfect)).toBe(true);
  expect(earnsBadge(before, "1-2", passed)).toBe(false);
  expect(earnsBadge(before, "1-2", failed)).toBe(false);
  expect(earnsBadge(before, "1-4", perfect)).toBe(false);
  expect(earnsBadge(allThree, "1-4", perfect)).toBe(false);
});

// A made-up world, with ids that no version of STAGES has.
const later: World = { stages: ["9-1", "9-2", "9-3", "9-4"] };
const worlds = [WORLD_1, later];
const sixStars: Progress = { "1-1": two, "1-2": two, "1-3": one, "1-4": one };
const bossOnly: Progress = { "1-1": two, "1-2": one, "1-3": one, "1-4": one };
const noBoss: Progress = { "1-1": gold, "1-2": gold };

test("a second world opens with 6 stars and the boss passed, and with neither alone", () => {
  expect(openStages(sixStars, worlds)).toEqual(["1-1", "1-2", "1-3", "1-4", "9-1"]);
  expect(openStages(bossOnly, worlds)).not.toContain("9-1");
  expect(openStages(noBoss, worlds)).not.toContain("9-1");
});

test("a world that is not in the list cannot open", () => {
  expect(openStages(sixStars, [WORLD_1])).toEqual(["1-1", "1-2", "1-3", "1-4"]);
  expect(gate(sixStars, WORLD_1)).toBe("open");
});

test("stars, gate and badge are those of the asked world", () => {
  const progress: Progress = { ...sixStars, "9-1": gold, "9-3": gold };
  expect(worldStars(progress, WORLD_1, worlds)).toBe(6);
  expect(worldStars(progress, later, worlds)).toBe(3);
  expect(worldStars({ ...noBoss, "9-1": gold }, later, worlds)).toBe(0);
  expect(gate(progress, later, worlds)).toBe("locked");
  expect(hasBadge(allThree, later)).toBe(false);
});

test("a shift earns the badge of its own world", () => {
  const perfect = { served: 5, wrongFirstTries: 0, stars: 3, gold: true } as const;
  const before: Progress = { ...allThree, "9-1": three, "9-2": three, "9-3": three };
  expect(earnsBadge(before, "9-4", perfect, worlds)).toBe(true);
});

test("merge keeps the best of a stage this version does not know", () => {
  expect(merge({ "9-1": one }, { "9-1": gold, "9-2": two })).toEqual({ "9-1": gold, "9-2": two });
});

test("the market opens with 6 stars and a passed 1-4, and is then the newest world", () => {
  const boss = { "1-1": one, "1-2": one, "1-3": one, "1-4": one };
  const six = { "1-1": two, "1-2": two, "1-3": one, "1-4": one };
  const five = { "1-1": two, "1-2": one, "1-3": one, "1-4": one };
  const noBoss = { "1-1": gold, "1-2": gold, "1-3": gold, "2-1": gold };
  for (const closed of [{}, boss, five, noBoss]) {
    expect(openStages(closed)).not.toContain("2-1");
    expect(newestWorld(closed)).toBe(WORLD_1);
  }
  expect(openStages(six)).toContain("2-1");
  expect(newestWorld(six)).toBe(WORLD_2);
  // Stars saved in the market before stay, and open nothing past the chain.
  expect(openStages({ ...six, "2-3": gold })).not.toContain("2-2");
});

test("the bakery opens with 6 market stars and a passed 2-4, and keeps the stars saved there", () => {
  const warung = { "1-1": two, "1-2": two, "1-3": one, "1-4": one };
  const five = { ...warung, "2-1": two, "2-2": one, "2-3": one, "2-4": one };
  const six = { ...five, "2-2": two };
  expect(openStages(five)).not.toContain("3-1");
  expect(newestWorld(five)).toBe(WORLD_2);
  expect(openStages(six)).toContain("3-1");
  expect(newestWorld(six)).toBe(WORLD_3);
  expect(worldStars({ ...six, "3-1": two }, WORLD_3)).toBe(2);
});

test("the minimarket opens with 6 bakery stars and a passed 3-4, and keeps the stars saved there", () => {
  const earlier = Object.fromEntries([...WORLD_1.stages, ...WORLD_2.stages].map((id) => [id, two]));
  const five = { ...earlier, "3-1": two, "3-2": one, "3-3": one, "3-4": one };
  const six = { ...five, "3-2": two };
  expect(openStages(five)).not.toContain("4-1");
  expect(gate(five, WORLD_3)).toBe("locked");
  expect(newestWorld(five)).toBe(WORLD_3);
  expect(openStages(six)).toContain("4-1");
  expect(gate(six, WORLD_3)).toBe("open");
  expect(newestWorld(six)).toBe(WORLD_4);
  const played = merge(six, { "4-1": two });
  expect(worldStars(played, WORLD_4)).toBe(2);
  expect(openStages(played)).toContain("4-2");
  const three = { stars: 3, gold: false } as const;
  const badged = { ...played, "4-1": three, "4-2": three, "4-3": three };
  expect(earnsBadge(badged, "4-4", { served: 3, wrongFirstTries: 1, ...three })).toBe(true);
});

test("the hypermarket opens with 6 minimarket stars and a passed 4-4, and a save of today loses nothing", () => {
  const earlier = Object.fromEntries(
    [...WORLD_1.stages, ...WORLD_2.stages, ...WORLD_3.stages].map((id) => [id, two]),
  );
  const five = { ...earlier, "4-1": two, "4-2": one, "4-3": one, "4-4": one };
  const noBoss = { ...earlier, "4-1": gold, "4-2": gold, "4-3": gold };
  const six = { ...five, "4-2": two };
  for (const closed of [five, noBoss]) {
    expect(openStages(closed)).not.toContain("5-1");
    expect(newestWorld(closed)).toBe(WORLD_4);
  }
  expect(openStages(six)).toContain("5-1");
  expect(gate(six, WORLD_4)).toBe("open");
  expect(newestWorld(six)).toBe(WORLD_5);
  expect(openStages(six)).toEqual([...Object.keys(six), "5-1"] as Array<StageId>);
  expect(worldStars(six, WORLD_4)).toBe(6);
});

test("the branches open with 6 hypermarket stars and a passed 5-4, and no save loses a star", () => {
  const earlier = Object.fromEntries(
    [WORLD_1, WORLD_2, WORLD_3, WORLD_4].flatMap(({ stages }) => stages).map((id) => [id, two]),
  );
  const five = { ...earlier, "5-1": two, "5-2": one, "5-3": one, "5-4": one };
  const noBoss = { ...earlier, "5-1": gold, "5-2": gold, "5-3": gold };
  const six = { ...five, "5-2": two };
  for (const closed of [five, noBoss]) {
    expect(openStages(closed)).not.toContain("6-1");
    expect(newestWorld(closed)).toBe(WORLD_5);
  }
  expect(openStages(six)).toEqual([...Object.keys(six), "6-1"] as Array<StageId>);
  expect(newestWorld(six)).toBe(WORLD_6);

  // Stars of World 6 from before, as from co-op or a newer version.
  const saved = { ...five, "6-2": gold, "6-4": gold };
  expect(openStages(saved)).toEqual(openStages(five));
  expect(worldStars(saved, WORLD_6)).toBe(0);
  expect(merge(saved, {})).toEqual(saved);
  expect(openStages({ ...saved, "5-2": two, "6-1": one })).toContain("6-3");
});

test("the last gate needs no stars, only a passed 6-4", () => {
  const before = Object.fromEntries(
    [WORLD_1, WORLD_2, WORLD_3, WORLD_4, WORLD_5]
      .flatMap(({ stages }) => stages)
      .map((id) => [id, two]),
  );
  const three = { ...before, "6-1": one, "6-2": one, "6-3": one };
  expect(gate(three, WORLD_6)).toBe("bossNotPassed");
  expect(gate({ ...three, "6-4": one }, WORLD_6)).toBe("open");
});
