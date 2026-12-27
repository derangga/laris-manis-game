import { describe, expect, test } from "bun:test";
import "@laris/game/deals";
import { shiftLeft, start, stopTimer } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { clockText } from "../../shift/moments";
import { shopMinutes, shopTime } from "./clock";

const open = (timer: boolean, patient = false, guided = false) =>
  start("5-4", { players: "solo", timer, patient, guided }, 42, 0);
const gone = (shift: Shift, index: number): Shift => ({
  ...shift,
  index,
  customer: { ...shift.customer, phase: "leaving" },
});

test("says 23.50 to 23.59, and then midnight", () => {
  expect([0, 9, 10].map((minutes) => shopTime(minutes))).toEqual(["23.50", "23.59", "00.00"]);
});

describe.each([false, true])("with a timer, patient %p", (patient) => {
  test("goes forward with the shift clock, and is at midnight exactly at 0:00", () => {
    const shift = open(true, patient);
    const length = shiftLeft(shift, 0)!;
    const shown = Array.from({ length: length / 1000 + 1 }, (_, i) =>
      shopMinutes(shift, clockText(length - i * 1000)),
    );
    expect(shown[0]).toBe(0);
    expect(shown.indexOf(10)).toBe(shown.length - 1);
    expect(shown).toEqual(shown.toSorted((a, b) => a - b));
    expect(shown[shown.length / 2 - 0.5]).toBe(5);
  });
});

test("stands at 23.50 while a guided customer is served", () => {
  const shift = open(true, false, true);
  expect(shopMinutes(shift, clockText(shiftLeft(shift, 999_000)!))).toBe(0);
});

test("goes with the customers without a timer, to midnight as the last one leaves", () => {
  const shift = open(false);
  const { limit } = shift.clock as { limit: number };
  expect(shopMinutes(shift, null)).toBe(0);
  const shown = Array.from({ length: limit }, (_, i) => shopMinutes(gone(shift, i), null));
  expect(shown).toEqual(shown.toSorted((a, b) => a - b));
  expect(shown.at(-1)).toBe(10);
  expect(shopMinutes({ ...shift, index: limit - 1 }, null)).toBeLessThan(10);
  expect(shopMinutes(gone(shift, limit + 3), null)).toBe(10);
});

test("never goes back when the timer is switched off", () => {
  const shift = stopTimer(open(true), 200_000);
  expect(shopMinutes(shift, null, 8)).toBe(8);
});
