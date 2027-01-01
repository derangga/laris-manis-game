import { expect, test } from "bun:test";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import { AppConfig } from "./config";

const read = (env: Record<string, string>) =>
  Effect.runSync(AppConfig.parse(ConfigProvider.fromUnknown(env))).appOrigins;

test("takes the origin of each address in the list", () => {
  const list = " http://localhost:5173 , https://game.test/, https://other.test/map?x=1,";
  expect(read({ APP_ORIGIN: list })).toEqual([
    "http://localhost:5173",
    "https://game.test",
    "https://other.test",
  ]);
});

test("is an empty list when nothing is set", () => {
  expect(read({})).toEqual([]);
  expect(read({ APP_ORIGIN: "" })).toEqual([]);
});

test("refuses an entry that is not an http or https address", () => {
  for (const bad of ["localhost:5173", "game.test", "ftp://game.test", "file:///x", "null"]) {
    expect(() => read({ APP_ORIGIN: `https://game.test,${bad}` })).toThrow("APP_ORIGIN");
  }
});
