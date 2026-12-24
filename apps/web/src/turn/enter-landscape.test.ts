import { expect, test } from "bun:test";
import { enterLandscape } from "./enter-landscape";

// Lets the fullscreen promise settle.
const settle = () =>
  new Promise((resolve) => {
    setTimeout(resolve);
  });

test("a browser with neither function is left alone", () => {
  expect(() => enterLandscape({}, {})).not.toThrow();
});

test("a refusal of either is swallowed", async () => {
  const asked: Array<string> = [];
  const refuse = (what: string) => () => {
    asked.push(what);
    return Promise.reject(new Error(what));
  };
  void enterLandscape({ requestFullscreen: refuse("full") }, { lock: refuse("lock") });
  await settle();
  expect(asked).toEqual(["full", "lock"]);
});

test("both are asked inside the tap, and the lock again in fullscreen", async () => {
  const asked: Array<string> = [];
  const grant = (what: string) => () => {
    asked.push(what);
    return Promise.resolve();
  };
  void enterLandscape({ requestFullscreen: grant("full") }, { lock: grant("lock") });
  expect(asked).toEqual(["full", "lock"]);
  await settle();
  expect(asked).toEqual(["full", "lock", "lock"]);
});

test("it says whether the browser can lock landscape", async () => {
  const no = () => Promise.reject(new Error("no"));
  const yes = () => Promise.resolve();
  expect(await enterLandscape({}, {})).toBe(false);
  expect(await enterLandscape({ requestFullscreen: yes }, { lock: no })).toBe(false);
  // Refused outside fullscreen, as on Android, and granted in it.
  let asks = 0;
  const second = () => (asks++ ? yes() : no());
  expect(await enterLandscape({ requestFullscreen: yes }, { lock: second })).toBe(true);
  expect(await enterLandscape({ requestFullscreen: no }, { lock: yes })).toBe(true);
});

test("a second tap decides, because it aborts the lock of the first", async () => {
  const abort: Array<() => void> = [];
  const pending = () =>
    new Promise<void>((_, reject) => {
      abort.push(() => reject(new Error("aborted")));
    });
  const first = enterLandscape({}, { lock: pending });
  const second = enterLandscape({}, { lock: () => Promise.resolve() });
  abort[0]!();
  expect([await first, await second]).toEqual([true, true]);
});
