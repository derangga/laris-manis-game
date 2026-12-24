import { expect, test } from "bun:test";
import { everyStageOpen } from "./every-stage";

test("every stage opened for dev keeps the child and invents no stars", () => {
  const { stages, current } = everyStageOpen({
    "1-1": { stars: 1, gold: false },
    "1-4": { stars: 3, gold: true },
  });
  expect(stages.map(({ state }) => state)).toEqual(["played", "next", "next", "played"]);
  expect(stages.map(({ stars }) => stars)).toEqual([1, 0, 0, 3]);
  expect(current).toBe(1);
});
