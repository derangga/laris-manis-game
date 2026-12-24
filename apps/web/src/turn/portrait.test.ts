import { afterAll, expect, test } from "bun:test";

const query = Object.assign(new EventTarget(), { matches: true });
const classes = new Set<string>();
const fakes = {
  innerWidth: 390,
  innerHeight: 844,
  matchMedia: () => query,
  document: { querySelector: () => ({ classList: classes }) },
};
// Put back after, as the other test files run in the same globals.
const real = Object.keys(fakes).map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const,
);
Object.assign(globalThis, fakes);
afterAll(() => {
  for (const [name, was] of real) {
    if (was) {
      Object.defineProperty(globalThis, name, was);
    } else {
      delete (globalThis as Record<string, unknown>)[name];
    }
  }
});
const { blocked, drawSideways, gameSize, turned, watchTurn } = await import("./portrait");
const turnTo = (portrait: boolean) => {
  query.matches = portrait;
  query.dispatchEvent(new Event("change"));
};

test("portrait blocks until the player plays sideways, which is turned only in portrait", () => {
  const heard: Array<boolean> = [];
  const unwatch = watchTurn(() => heard.push(blocked()));
  expect([blocked(), turned()]).toEqual([true, false]);
  expect(gameSize()).toEqual({ width: 390, height: 844 });

  drawSideways();
  expect([blocked(), turned(), [...classes]]).toEqual([false, true, ["sideways"]]);
  expect(gameSize()).toEqual({ width: 844, height: 390 });

  turnTo(false);
  expect([blocked(), turned()]).toEqual([false, false]);
  turnTo(true);
  expect([blocked(), turned()]).toEqual([false, true]);

  expect(heard).toEqual([false, false, false]);
  unwatch();
  turnTo(false);
  expect(heard).toHaveLength(3);
});
