import { expect, test } from "bun:test";
import type { Progress } from "@laris/game/progress";
import { fresh } from "../save/check";
import { reached, SCENES } from "./list";
import type { Scene } from "./list";

const names = (progress: Progress, seen?: Array<string>, scenes?: ReadonlyArray<Scene>) =>
  reached({ ...fresh(), progress, ...(seen && { seen }) }, scenes).map(({ name }) => name);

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

// The places of scenes 2 and 3 of docs/game-story.md, which are not built yet.
const LATER: ReadonlyArray<Scene> = [
  ...SCENES,
  { name: "bakery", title: () => "", at: { stage: "3-1", map: true } },
  { name: "wedding", title: () => "", at: { stage: "3-4" } },
];

test("who passed World 3 before the scenes existed has scenes 1 to 3", () => {
  const worlds = [1, 2, 3].flatMap((w) => [1, 2, 3, 4].map((s) => `${w}-${s}` as const));
  expect(names(passed(...worlds), undefined, LATER)).toEqual([
    "opening",
    "market",
    "bakery",
    "wedding",
  ]);
  // Without a star on 3-4, its scene is not reached.
  expect(names(passed(...worlds.slice(0, -1)), undefined, LATER)).toEqual([
    "opening",
    "market",
    "bakery",
  ]);
});
