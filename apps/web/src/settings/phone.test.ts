import { expect, test } from "bun:test";
import { isIPhone, runsFromHomeScreen } from "./phone";

test("knows an iPhone by its user agent", () => {
  expect(isIPhone("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1")).toBe(
    true,
  );
  expect(isIPhone("Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140 Mobile")).toBe(false);
  expect(isIPhone("Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) Safari/604.1")).toBe(false);
});

test("knows a game started from the Home Screen", () => {
  expect(runsFromHomeScreen(() => false, undefined)).toBe(false);
  expect(runsFromHomeScreen(() => false, false)).toBe(false);
  expect(runsFromHomeScreen(() => true, undefined)).toBe(true);
  expect(runsFromHomeScreen(() => false, true)).toBe(true);
});
