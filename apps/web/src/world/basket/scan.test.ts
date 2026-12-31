import { expect, test } from "bun:test";
import { tapHandlers } from "./scan";

test("a tap counts once, by finger, keyboard or screen reader", () => {
  const calls: Array<string> = [];
  const tap = tapHandlers(
    () => calls.push("tap"),
    () => calls.push("press"),
  );
  const preventDefault = () => {};

  tap.onPointerDown({ button: 0, preventDefault });
  expect(calls).toEqual(["press", "tap"]);

  calls.length = 0;
  tap.onPointerDown({ button: 2, preventDefault });
  // The click that follows a finger has a count.
  tap.onClick({ detail: 1 });
  expect(calls).toEqual([]);

  tap.onClick({ detail: 0 });
  expect(calls).toEqual(["tap"]);
});
