import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import { expire, start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { cuesAfter, dueCues, helloCue, WALK_MS } from "./moments";
import type { Cue } from "./moments";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;

function game(guided = false) {
  let shift = start("1-1", { ...options, guided }, 42, 0);
  let cues: Array<Cue> = [];
  const to = (next: Shift, now: number) => {
    cues = cuesAfter(cues, shift, next, now);
    shift = next;
  };
  const act = (action: Action, now: number) => {
    const result = apply(shift, "money", action, now);
    if (!result.ok) {
      throw new Error(result.error);
    }
    to(result.value.shift, now);
  };
  return {
    shift: () => shift,
    expire: (now: number) => to(expire(shift, now).shift, now),
    answer(now: number, right: boolean) {
      const items = shift.customer.items.map((item) => ({ ...item, revealed: true }));
      to({ ...shift, customer: { ...shift.customer, items } }, now);
      const amount = totalOf(items);
      act({ kind: "enterTotal", amount: right ? amount : ((amount + 1) as typeof amount) }, now);
    },
    take: (now: number) => act({ kind: "takeMoney" }, now),
    // What is still to come, then forgotten.
    cues() {
      const said = cues.map(({ id, at }) => `${id}@${at}`);
      cues = [];
      return said;
    },
    pending: () => cues.map(({ id }) => id),
  };
}

describe("cuesAfter", () => {
  test("gives the bag and the coin after a right total, then bye and the next hello", () => {
    const g = game();
    g.answer(1000, true);
    expect(g.cues()).toEqual(["bag@1200", "coin@1450"]);
    g.take(2000);
    expect(g.cues()).toEqual(["bye@2400"]);
    const next = 2000 + 10_000;
    g.expire(next);
    expect(g.cues()).toEqual([`hello@${next + WALK_MS + 150}`]);
  });

  test("drops the bag and the coin when the money is taken at once", () => {
    const g = game();
    g.answer(1000, true);
    g.take(1100);
    expect(g.pending()).toEqual(["bye"]);
  });

  test("lets Oyen meow now and then, and not always for the same regular", () => {
    const g = game();
    const meowed: Array<[number, string]> = [];
    for (let i = 0, now = 0; i < 8; i++, now += 12_000) {
      g.answer(now, true);
      if (g.pending().includes("meow")) {
        meowed.push([i, g.shift().customer.regular]);
      }
      g.take(now + 1000);
      g.expire(now + 12_000);
    }
    expect(meowed.map(([i]) => i)).toEqual([2, 6]);
    expect(meowed[0]![1]).not.toBe(meowed[1]![1]);
  });

  test("gives nenek once, at the second wrong total", () => {
    const g = game();
    g.answer(1000, false);
    expect(g.cues()).toEqual([]);
    g.answer(2000, false);
    expect(g.cues()).toEqual(["nenek@2400"]);
    g.answer(3000, false);
    expect(g.cues()).toEqual([]);
  });

  test("gives no nenek for the guided customer, who has her already", () => {
    const g = game(true);
    g.answer(1000, false);
    g.answer(2000, false);
    expect(g.cues()).toEqual([]);
  });

  test("gives leave when patience ran out, and close once at 0:00", () => {
    const g = game();
    g.expire(46_000);
    expect(g.cues()).toEqual(["leave@46000"]);
    g.expire(1_000_000);
    expect(g.cues().filter((cue) => cue.startsWith("close"))).toHaveLength(1);
    g.expire(1_000_001);
    expect(g.cues()).toEqual([]);
  });

  test("says hello in the voice of the one who steps up", () => {
    const g = game();
    expect(helloCue(g.shift(), 0).variant).toBe("ibu");
  });
});

test("dueCues keeps what is to come and drops what is long past", () => {
  const cues: Array<Cue> = [
    { id: "coin", at: 100 },
    { id: "bag", at: 900 },
    { id: "bye", at: 1100 },
  ];
  expect(dueCues(cues, 1000)).toEqual({ due: [cues[1]!], pending: [cues[2]!] });
});
