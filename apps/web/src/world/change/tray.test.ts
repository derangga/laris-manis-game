import { expect, test } from "bun:test";
import { money } from "@laris/game/money";
import { keyed, picked, spread } from "./tray";

const [one, two, five, twenty] = [money(1), money(2), money(5), money(20)];

test("takes at most ten pieces", () => {
  let tray = picked([], five);
  for (let i = 0; i < 20; i++) {
    tray = picked(tray, one);
  }
  expect(tray).toHaveLength(10);
});

test("Hapus takes back the last one, a digit only says so, and Oke needs a piece", () => {
  expect(keyed([five, two], "del")).toEqual({ kind: "tray", tray: [five], told: false });
  expect(keyed([five], "7")).toEqual({ kind: "tray", tray: [five], told: true });
  expect(keyed([five], "ok")).toEqual({ kind: "give" });
  expect(keyed([], "ok")).toEqual({ kind: "none" });
});

test.each([280, 446])("keeps ten pieces on a tray %i wide, in the order of the taps", (width) => {
  for (const piece of [one, twenty]) {
    const at = spread(
      Array.from({ length: 10 }, () => piece),
      width,
    );
    expect(at.map(({ x }) => x)).toEqual(at.map(({ x }) => x).toSorted((a, b) => a - b));
    expect(at.at(-1)!.x + at.at(-1)!.width).toBeLessThanOrEqual(width);
  }
});
