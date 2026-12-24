import { expect, test } from "bun:test";
import { enterLandscape } from "./enter-landscape";

// Lets the fullscreen promise settle.
const settle = () => new Promise((resolve) => setTimeout(resolve));

test("a browser with neither function is left alone", () => {
  expect(() => enterLandscape({}, {})).not.toThrow();
});

test("a refusal of either is swallowed", async () => {
  const asked: string[] = [];
  const refuse = (what: string) => () => {
    asked.push(what);
    return Promise.reject(new Error(what));
  };
  enterLandscape({ requestFullscreen: refuse("full") }, { lock: refuse("lock") });
  await settle();
  expect(asked).toEqual(["full", "lock"]);
});

test("both are asked inside the tap, and the lock again in fullscreen", async () => {
  const asked: string[] = [];
  const grant = (what: string) => () => {
    asked.push(what);
    return Promise.resolve();
  };
  enterLandscape({ requestFullscreen: grant("full") }, { lock: grant("lock") });
  expect(asked).toEqual(["full", "lock"]);
  await settle();
  expect(asked).toEqual(["full", "lock", "lock"]);
});
