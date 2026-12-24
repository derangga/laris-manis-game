import { expect, test } from "bun:test";
import { earnsBadge, gate, hasBadge, merge, openStages, outcome, worldStars } from "./progress";
import type { Progress } from "./progress";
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
  expect(worldStars(progress)).toBe(1);
  expect(gate(progress)).toBe("locked");
});

test("the gate needs 6 stars and a passed boss", () => {
  expect(gate({})).toBe("locked");
  expect(gate({ "1-1": two, "1-2": one, "1-3": one, "1-4": one })).toBe("locked");
  expect(gate({ "1-1": gold, "1-2": gold })).toBe("bossNotPassed");
  expect(gate({ "1-1": two, "1-2": one, "1-3": one, "1-4": two })).toBe("open");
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

const three = { stars: 3, gold: false } as const;
const allThree: Progress = { "1-1": three, "1-2": gold, "1-3": three, "1-4": three };

test("the badge needs 3 stars on every stage", () => {
  expect(hasBadge({})).toBe(false);
  expect(hasBadge({ "1-1": three, "1-2": three, "1-3": three })).toBe(false);
  expect(hasBadge({ ...allThree, "1-4": two })).toBe(false);
  expect(hasBadge(allThree)).toBe(true);
  expect(hasBadge({ "1-1": gold, "1-2": gold, "1-3": gold, "1-4": gold })).toBe(true);
});

test("a stage saved out of order from co-op counts for the badge", () => {
  const before: Progress = { "1-1": three, "1-3": three, "1-4": gold };
  expect(hasBadge(before)).toBe(false);
  expect(hasBadge(merge(before, { "1-2": three }))).toBe(true);
});

test("playing the last stage again does not earn the badge again", () => {
  const before: Progress = { ...allThree, "1-4": two };
  const after = merge(before, { "1-4": three });
  expect([hasBadge(before), hasBadge(after)]).toEqual([false, true]);
  // A worse replay keeps the best, so it was already true before the next shift.
  expect(hasBadge(merge(after, { "1-4": one }))).toBe(true);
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
