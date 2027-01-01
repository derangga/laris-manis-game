import type { Best, Progress } from "@laris/game/progress";
import { expect, test } from "bun:test";
import { fresh } from "../save/check";
import type { SaveData } from "../save/check";
import { bothHaveStars, joinOf, toSend } from "./join";

const one: Best = { stars: 1, gold: false };
const two: Best = { stars: 2, gold: false };
const gold: Best = { stars: 3, gold: true };
const save = (over: Partial<SaveData> = {}): SaveData => ({ ...fresh(), ...over });
const cloud = (progress: Progress = {}, player: "bimo" | "tala" | null = null) => ({
  profileId: "p",
  player,
  progress,
});

// The rows of system design section 5, "Join device progress with account progress".
test("no stars on either side: joins, asks nothing", () => {
  expect(joinOf(save(), cloud())).toBe("take");
});

test("stars on the device only: sends them", () => {
  const device = save({ progress: { "1-1": one } });
  expect(joinOf(device, cloud())).toBe("send");
  expect(toSend(device, cloud())).toEqual({ results: [{ stageId: "1-1", ...one }] });
});

test("stars in the account only: takes them", () => {
  expect(joinOf(save(), cloud({ "1-1": one }))).toBe("take");
});

test("stars on both sides, none better on the device: takes the account's", () => {
  const theirs = cloud({ "1-1": two, "1-2": one });
  for (const progress of [{ "1-1": one }, { "1-1": two }, { "1-2": one }]) {
    expect(joinOf(save({ progress }), theirs)).toBe("take");
    // Until #172 asks, a pass changes nothing here.
    expect(bothHaveStars(save({ progress }), theirs)).toBe(true);
  }
});

test("better stars on the device: asks", () => {
  const theirs = cloud({ "1-1": { stars: 3, gold: false } });
  for (const progress of [{ "1-1": gold }, { "1-2": one }]) {
    expect(joinOf(save({ progress }), theirs)).toBe("ask");
  }
});

test("a save of another account is always asked about, also for an account without stars", () => {
  for (const progress of [{}, { "1-1": one }]) {
    expect(joinOf(save({ profileId: "q", progress }), cloud())).toBe("ask");
  }
});

test("a joined save sends what is better, and else takes or does nothing", () => {
  const theirs = cloud({ "1-1": two, "1-2": one }, "tala");
  const joined = (over: Partial<SaveData>) => save({ profileId: "p", player: "tala", ...over });
  expect(joinOf(joined({ progress: theirs.progress }), theirs)).toBe("nothing");
  expect(joinOf(joined({ progress: { "1-1": two } }), theirs)).toBe("take");
  expect(joinOf(joined({ progress: theirs.progress, player: "bimo" }), theirs)).toBe("take");
  expect(joinOf(joined({ progress: { "1-1": gold, "1-3": one } }), theirs)).toBe("send");
  expect(toSend(joined({ progress: { "1-1": gold, "1-2": one } }), theirs)).toEqual({
    results: [{ stageId: "1-1", ...gold }],
  });
  expect(joinOf(joined({ progress: theirs.progress, playerToSend: true }), theirs)).toBe("send");
});

test("a guest's choice is sent when the account has another, and never a stage it cannot take", () => {
  expect(toSend(save({ player: "bimo" }), cloud({}, "tala"))).toEqual({
    results: [],
    player: "bimo",
  });
  expect(toSend(save({ player: "bimo" }), cloud({}, "bimo"))).toEqual({ results: [] });
  expect(toSend(save({ progress: { "7-1": one } }), cloud())).toEqual({ results: [] });
});
