import { expect, test } from "bun:test";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { appConfig } from "./config";

const read = (env: Record<string, string>) =>
  Effect.runSync(appConfig("test").parse(ConfigProvider.fromUnknown(env))).appOrigins;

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

test("opens dev sign-in only under alchemy dev, and keeps a deployed cookie Secure", () => {
  const settings = (env: Record<string, string>, stage = "test") =>
    Effect.runSync(appConfig(stage).parse(ConfigProvider.fromUnknown(env)));
  const local = { DEV_AUTH: "true", SESSION_COOKIE_SECURE: "false" };
  expect(settings(local)).toMatchObject({ devSignIn: false, secureCookies: true });
  expect(settings({ ...local, ALCHEMY_DEV: "true" })).toMatchObject({
    devSignIn: true,
    secureCookies: false,
  });
  expect(settings({ ALCHEMY_DEV: "true" })).toMatchObject({
    devSignIn: false,
    secureCookies: true,
  });
  expect(settings({ ...local, ALCHEMY_DEV: "true" }, "prod")).toMatchObject({
    devSignIn: false,
    secureCookies: true,
  });
});

test("has Google only with all three settings, and refuses a short cookie key", () => {
  const google = (env: Record<string, string>) =>
    Effect.runSync(appConfig("test").parse(ConfigProvider.fromUnknown(env))).google;
  const all = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "s", COOKIE_KEY: "k".repeat(32) };
  expect(Option.isSome(google(all))).toBe(true);
  for (const name of Object.keys(all)) {
    expect(Option.isNone(google({ ...all, [name]: "" }))).toBe(true);
  }
  const short = () => google({ ...all, COOKIE_KEY: "made-up-but-too-short" });
  expect(short).toThrow("COOKIE_KEY");
  expect(short).not.toThrow("made-up-but-too-short");
});
