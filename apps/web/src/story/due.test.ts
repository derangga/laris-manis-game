import { expect, test } from "bun:test";
import { fresh } from "../save/check";
import { due } from "./due";

test("a scene is due until it is seen or its world has a star", () => {
  expect(due("market", "2-1", fresh())).toBe(true);
  expect(due("market", "2-1", { ...fresh(), seen: ["later"] })).toBe(true);
  expect(due("market", "2-1", { ...fresh(), seen: ["market"] })).toBe(false);
  expect(due("market", "2-1", { ...fresh(), progress: { "2-1": { stars: 1, gold: false } } })).toBe(
    false,
  );
});
