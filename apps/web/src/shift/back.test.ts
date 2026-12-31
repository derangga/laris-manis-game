import { expect, test } from "bun:test";
import { createBack } from "./back";

// A browser's history, whose back() and forward() land only when `land` runs them.
function fake(states: Array<string | null> = [null]) {
  let at = states.length - 1;
  const moves: Array<number> = [];
  const listeners = new Set<() => void>();
  const go = (by: number) => void moves.push(by);
  const land = () => {
    for (let by = moves.shift(); by !== undefined; by = moves.shift()) {
      const to = at + by;
      // Past the first entry is the page before the game.
      expect(to).toBeGreaterThanOrEqual(0);
      if (to < states.length) {
        at = to;
        listeners.forEach((listener) => listener());
      }
    }
  };
  const back = createBack({
    history: {
      get state() {
        return states[at]!;
      },
      pushState: (state: string) => {
        states.splice(++at, states.length, state);
      },
      back: () => go(-1),
      forward: () => go(1),
    },
    addEventListener: (_, listener) => void listeners.add(listener),
  });
  // A shift on the screen, which counts its Backs.
  const shift = () => {
    const heard = { backs: 0, letGo: () => {} };
    heard.letGo = back.holdBack(() => heard.backs++);
    return heard;
  };
  return {
    ...back,
    shift,
    land,
    // The child's Back and Forward.
    press: (by = -1) => {
      go(by);
      land();
    },
    // How many entries the child is past the one the game opened on.
    depth: () => at,
  };
}

test("each Back asks the shift, and it keeps its one entry", () => {
  const browser = fake();
  const shift = browser.shift();
  for (let times = 1; times <= 3; times++) {
    browser.press();
    expect([shift.backs, browser.depth()]).toEqual([times, 1]);
  }
});

test("a shift that leaves takes its entry away", () => {
  const browser = fake();
  const shift = browser.shift();
  shift.letGo();
  browser.land();
  expect([shift.backs, browser.depth()]).toEqual([0, 0]);
});

test("a new shift while the old entry is being taken away has one entry", () => {
  const browser = fake();
  const old = browser.shift();
  old.letGo();
  const next = browser.shift();
  browser.land();
  expect([old.backs, next.backs, browser.depth()]).toEqual([0, 0, 1]);
  browser.press();
  expect([next.backs, browser.depth()]).toEqual([1, 1]);
});

test("a second shift that leaves before the old entry is gone leaves none", () => {
  const browser = fake();
  browser.shift().letGo();
  browser.shift().letGo();
  browser.land();
  expect(browser.depth()).toBe(0);
});

test("an old shift cannot let go of a newer one's entry", () => {
  const browser = fake();
  const old = browser.shift();
  browser.shift();
  old.letGo();
  browser.land();
  expect(browser.depth()).toBe(1);
});

test("a shift that ends while the entry is coming back leaves none", () => {
  const browser = fake();
  let asked = 0;
  // The shift ends right in its Back, with forward() still on its way.
  const letGo: () => void = browser.holdBack(() => {
    asked++;
    letGo();
  });
  browser.press();
  expect([asked, browser.depth()]).toEqual([1, 0]);
});

test("Forward after a shift comes back by itself", () => {
  const browser = fake();
  const shift = browser.shift();
  shift.letGo();
  browser.land();
  browser.press(1);
  expect([shift.backs, browser.depth()]).toEqual([0, 0]);
});

test("the entry that a reload left is taken away", () => {
  const browser = fake([null, "shift"]);
  browser.dropOldEntry();
  browser.land();
  expect(browser.depth()).toBe(0);
  // And so is the entry of the next shift.
  browser.shift().letGo();
  browser.land();
  expect(browser.depth()).toBe(0);
});
