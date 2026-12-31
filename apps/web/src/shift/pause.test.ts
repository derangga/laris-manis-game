import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { flush } from "solid-js";
import { createPause } from "./pause";

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

const transition = () => {
  const made = {
    transitionProperty: "transform",
    playState: "running",
    drifts: false,
    get currentTime() {
      return 40;
    },
    set currentTime(_) {
      made.drifts = false;
    },
    pauses: 0,
    plays: 0,
    pause() {
      made.pauses++;
      made.playState = "paused";
      // A step further on at the next frame, unless its time is set.
      made.drifts = true;
    },
    play() {
      made.plays++;
      made.playState = "running";
    },
  };
  return made;
};

// A shift on a screen, which notes what the pause asks of it.
function fake() {
  const is = {
    upright: false,
    hidden: false,
    gone: false,
    watching: true,
    // The time ran out, and the shift has not heard yet.
    due: false,
    over: false,
    reported: false,
    ended: false,
    standing: false,
    animations: [] as Array<object>,
  };
  const calls: Array<string> = [];
  const note = (call: string) => () => void calls.push(call);
  const pause = createPause({
    clock: {
      stop: () => {
        is.standing = true;
        calls.push("stop");
      },
      go: () => {
        is.standing = false;
        calls.push("go");
      },
      stopped: () => is.standing,
    },
    wake: { hold: note("hold"), release: note("release") },
    blocked: () => is.upright,
    hidden: () => is.hidden,
    graphics: () => (is.watching ? { gone: () => is.gone } : undefined),
    expire: () => {
      calls.push("expire");
      is.over ||= is.due;
    },
    over: () => is.over,
    reported: () => is.reported,
    ended: () => is.ended,
    end: () => {
      is.ended = true;
      calls.push("end");
    },
    refresh: note("refresh"),
    draw: note("draw"),
    setDeadline: note("deadline"),
    animations: () => is.animations as Array<Animation>,
    focusPause: note("focus"),
    closeCard: note("close"),
    noPicture: note("noPicture"),
  });
  const halt = () => {
    flush();
    return pause.halt();
  };
  // What was asked since the last look.
  const asked = () => calls.splice(0);
  const turn = (upright: boolean) => {
    is.upright = upright;
    pause.onTurn();
  };
  const see = (seen: boolean) => {
    is.hidden = !seen;
    pause.onVisibility();
  };
  const graphics = (there: boolean) => {
    is.gone = !there;
    pause.onGraphics();
  };
  // Each way into the four states.
  const to = {
    no: () => {},
    paused: pause.onPauseButton,
    counting: () => {
      pause.onPauseButton();
      pause.count();
    },
    waiting: () => turn(true),
  };
  // How often the graphics were given up in the next `ms`.
  const after = (ms: number) => {
    asked();
    jest.advanceTimersByTime(ms);
    return asked().filter((call) => call === "noPicture").length;
  };
  return { ...pause, is, halt, asked, turn, see, graphics, to, after };
}

test("the card, the countdown and going on, each with its calls in order", () => {
  const shift = fake();
  expect(shift.halt()).toBe("no");
  shift.onPauseButton();
  expect([shift.halt(), shift.asked()]).toEqual([
    "paused",
    ["expire", "stop", "release", "refresh"],
  ]);
  shift.count();
  expect([shift.halt(), shift.asked()]).toEqual(["counting", ["hold", "focus"]]);
  shift.go();
  expect([shift.halt(), shift.asked()]).toEqual(["no", ["draw", "go", "deadline"]]);
});

test("a pause during the countdown brings the card again, and a turned phone waits", () => {
  const card = fake();
  card.to.counting();
  card.onPauseButton();
  expect(card.halt()).toBe("paused");

  const turned = fake();
  turned.to.counting();
  turned.turn(true);
  expect(turned.halt()).toBe("waiting");
  turned.turn(false);
  expect(turned.halt()).toBe("counting");
});

test("a pause lets the shift expire first, and a finished shift has none but in its report", () => {
  const shift = fake();
  shift.is.due = true;
  shift.onPauseButton();
  expect([shift.halt(), shift.asked()]).toEqual(["no", ["expire"]]);
  shift.turn(true);
  expect([shift.halt(), shift.asked()]).toEqual(["no", ["expire"]]);
  shift.is.reported = true;
  shift.turn(false);
  shift.onPauseButton();
  expect([shift.halt(), shift.asked()]).toEqual([
    "paused",
    ["expire", "stop", "release", "refresh"],
  ]);
});

test("a hidden page stops the shift, and seen again only a waiting one goes on", () => {
  for (const [from, hidden, seen] of [
    ["no", "paused", "paused"],
    ["counting", "paused", "paused"],
    ["paused", "paused", "paused"],
    ["waiting", "waiting", "counting"],
  ] as const) {
    const shift = fake();
    shift.to[from]();
    // The phone is held sideways again while the page is away.
    shift.is.upright = false;
    shift.see(false);
    expect([from, shift.halt()]).toEqual([from, hidden]);
    // Only a finished shift ends there.
    expect(shift.asked()).not.toContain("end");
    shift.see(true);
    expect([from, shift.halt()]).toEqual([from, seen]);
    // A card does not keep the screen on.
    expect([from, shift.asked().includes("hold")]).toEqual([from, seen === "counting"]);
  }
});

test("a shift that came up on a hidden page holds the screen on once seen", () => {
  const shift = fake();
  shift.see(true);
  expect(shift.asked()).toEqual(["hold"]);
  shift.is.ended = true;
  shift.see(true);
  expect(shift.asked()).toEqual([]);
});

test("a hidden page takes the result of a finished shift", () => {
  const shift = fake();
  shift.is.due = true;
  shift.see(false);
  expect([shift.halt(), shift.asked()]).toEqual(["no", ["expire", "end"]]);
});

test("an upright phone waits, and a card stays", () => {
  for (const [from, upright] of [
    ["no", "waiting"],
    ["counting", "waiting"],
    ["paused", "paused"],
  ] as const) {
    const shift = fake();
    shift.to[from]();
    shift.turn(true);
    expect([from, shift.halt()]).toEqual([from, upright]);
    shift.turn(false);
    expect([from, shift.halt()]).toEqual([from, upright === "paused" ? "paused" : "counting"]);
  }
});

test("Lanjut on a hidden page or an upright phone waits, then counts", () => {
  const away = fake();
  away.to.paused();
  away.is.hidden = true;
  away.count();
  expect(away.halt()).toBe("waiting");
  away.see(true);
  expect(away.halt()).toBe("counting");

  const upright = fake();
  upright.to.paused();
  upright.is.upright = true;
  upright.count();
  expect(upright.halt()).toBe("waiting");
  upright.turn(false);
  expect(upright.halt()).toBe("counting");
});

test("lost graphics are waited for, and drawn once when back", () => {
  for (const [from, lost, back] of [
    ["no", "waiting", "counting"],
    ["counting", "waiting", "counting"],
    ["paused", "paused", "paused"],
  ] as const) {
    const shift = fake();
    shift.to[from]();
    shift.graphics(false);
    expect([from, shift.halt()]).toEqual([from, lost]);
    shift.asked();
    shift.graphics(true);
    expect([from, shift.halt(), shift.asked()]).toEqual([
      from,
      back,
      back === "counting" ? ["draw", "hold", "focus"] : ["draw"],
    ]);
  }
});

test("upright and without graphics, it counts only once both are back", () => {
  const turnFirst = fake();
  turnFirst.turn(true);
  turnFirst.graphics(false);
  turnFirst.turn(false);
  expect(turnFirst.halt()).toBe("waiting");
  turnFirst.graphics(true);
  expect(turnFirst.halt()).toBe("counting");

  const graphicsFirst = fake();
  graphicsFirst.graphics(false);
  graphicsFirst.turn(true);
  graphicsFirst.graphics(true);
  expect(graphicsFirst.halt()).toBe("waiting");
  graphicsFirst.turn(false);
  expect(graphicsFirst.halt()).toBe("counting");
});

test("lost graphics are given up after 5 seconds on a page that is seen", () => {
  const shift = fake();
  shift.graphics(false);
  expect(shift.after(4999)).toBe(0);
  expect(shift.after(1)).toBe(1);

  const hidden = fake();
  hidden.graphics(false);
  // Seen for 3 seconds, which do not count once the page is gone.
  jest.advanceTimersByTime(3000);
  hidden.see(false);
  expect(hidden.after(60_000)).toBe(0);
  hidden.see(true);
  expect(hidden.after(4999)).toBe(0);
  expect(hidden.after(1)).toBe(1);
});

test("behind a card the limit waits, and Lanjut starts it", () => {
  const shift = fake();
  shift.graphics(false);
  // The card comes over the wait, which has no way out of its own.
  shift.onPauseButton();
  expect(shift.halt()).toBe("paused");
  expect(shift.after(60_000)).toBe(0);
  shift.count();
  expect(shift.halt()).toBe("waiting");
  expect(shift.after(4999)).toBe(0);
  expect(shift.after(1)).toBe(1);
});

test("graphics that come back, or a shift that leaves, take the limit away", () => {
  const back = fake();
  back.graphics(false);
  back.graphics(true);
  expect(back.after(60_000)).toBe(0);

  const left = fake();
  left.graphics(false);
  left.stop();
  expect(left.after(60_000)).toBe(0);
});

test("a finished shift needs no picture, but its report does", () => {
  const over = fake();
  over.is.over = true;
  over.graphics(false);
  expect([over.halt(), over.after(60_000)]).toEqual(["no", 0]);

  const report = fake();
  report.is.over = true;
  report.is.reported = true;
  report.graphics(false);
  expect([report.halt(), report.after(5000)]).toEqual(["waiting", 1]);
});

test("a report that comes after the graphics were lost still needs them", () => {
  const soon = fake();
  soon.is.over = true;
  soon.graphics(false);
  soon.is.reported = true;
  expect(soon.after(5000)).toBe(1);

  // The hidden page ends the shift, and its report is there once the page is seen.
  const later = fake();
  later.is.over = true;
  later.graphics(false);
  later.see(false);
  later.is.reported = true;
  expect(later.after(60_000)).toBe(0);
  later.see(true);
  expect(later.after(5000)).toBe(1);
});

test("Lanjut before the canvas is watched waits for graphics", () => {
  const shift = fake();
  shift.to.paused();
  shift.is.watching = false;
  shift.count();
  expect(shift.halt()).toBe("waiting");
});

test("Back opens the card, also over a wait for graphics, and closes it again", () => {
  const shift = fake();
  shift.onBack();
  expect(shift.halt()).toBe("paused");
  shift.asked();
  shift.onBack();
  // The card's close then goes on with the shift.
  expect([shift.halt(), shift.asked()]).toEqual(["paused", ["close"]]);

  const lost = fake();
  lost.graphics(false);
  lost.onBack();
  expect(lost.halt()).toBe("paused");

  // With its graphics there, the wait ends by itself.
  const waiting = fake();
  waiting.turn(true);
  waiting.onPauseButton();
  expect(waiting.halt()).toBe("waiting");

  const upright = fake();
  upright.turn(true);
  upright.asked();
  upright.onBack();
  expect([upright.halt(), upright.asked()]).toEqual(["waiting", []]);
});

test("a transition is held once and played once, but not one that was replaced", () => {
  const shift = fake();
  const kept = transition();
  const replaced = transition();
  // A CSS animation, which the class of the screen holds.
  const other = { playState: "running" };
  shift.is.animations = [kept, replaced, other];
  shift.onPauseButton();
  shift.onPauseButton();
  expect(kept.drifts).toBe(false);
  replaced.playState = "idle";
  shift.count();
  shift.go();
  // Over, and then held by something else: the next pause has nothing of it.
  kept.playState = "paused";
  shift.is.animations = [];
  shift.onPauseButton();
  shift.count();
  shift.go();
  expect([kept.pauses, kept.plays]).toEqual([1, 1]);
  expect([replaced.pauses, replaced.plays]).toEqual([1, 0]);
});

test("the report goes on without a countdown", () => {
  const shift = fake();
  shift.is.over = true;
  shift.is.reported = true;
  shift.onPauseButton();
  shift.asked();
  shift.count();
  expect([shift.halt(), shift.asked()]).toEqual(["no", ["draw", "go", "deadline"]]);
});
