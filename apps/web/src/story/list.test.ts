import { expect, test } from "bun:test";
import type { Progress } from "@laris/game/progress";
import { fresh } from "../save/check";
import { reached } from "./list";

const names = (progress: Progress, seen?: Array<string>) =>
  reached({ ...fresh(), progress, ...(seen && { seen }) }).map(({ name }) => name);

const passed = (...stages: Array<`${number}-${number}`>): Progress =>
  Object.fromEntries(stages.map((id) => [id, { stars: 2, gold: false }]));

const WORLD_1 = ["1-1", "1-2", "1-3", "1-4"] as const;

test("a new player has only the opening", () => {
  expect(names({})).toEqual(["opening"]);
  // The market is open, but the child has not been in its story.
  expect(names(passed(...WORLD_1))).toEqual(["opening"]);
});

test("a scene is reached once its stage has a star, or once it is seen", () => {
  expect(names(passed(...WORLD_1, "2-1"))).toEqual(["opening", "market"]);
  expect(names({}, ["market"])).toEqual(["opening", "market"]);
});

test("who passed World 3 before the scenes existed has scenes 1 to 3", () => {
  const worlds = [1, 2, 3].flatMap((w) => [1, 2, 3, 4].map((s) => `${w}-${s}` as const));
  expect(names(passed(...worlds))).toEqual(["opening", "market", "bakery", "wedding"]);
  expect(names(passed(...worlds, "4-1"))).toContain("minimarket");
  expect(names(passed(...worlds, "5-1"))).toEqual(
    expect.arrayContaining(["hypermarket", "grandopening"]),
  );
  expect(names(passed(...worlds, "6-1"))).toEqual(expect.arrayContaining(["branches", "bandung"]));
  expect(names(passed(...worlds, "6-1"))).not.toContain("yogya");
  expect(names({}, ["yogya", "bali", "jakarta"])).toEqual(["opening", "yogya", "bali", "jakarta"]);
  // Without a star on 3-4, its scene is not reached.
  expect(names(passed(...worlds.slice(0, -1)))).toEqual(["opening", "market", "bakery"]);
});

test("the ending is reached only by the star on 6-4", () => {
  expect(names({}, ["ending"])).toEqual(["opening"]);
  expect(names(passed("6-4"))).toContain("ending");
});
