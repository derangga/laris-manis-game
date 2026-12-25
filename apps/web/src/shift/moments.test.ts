import { describe, expect, test } from "bun:test";
import { apply, DRAWER } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/bread";
import { changeDue, totalOf } from "@laris/game/customer";
import { expire, start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { GIVE_MS, stepOf } from "../world/change/step";
import { cuesAfter, dueCues, helloCue, hudOf, observe, TAKE_MS, WALK_MS } from "./moments";
import type { Cue, Moments } from "./moments";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;

function game(guided = false, stage: StageId = "1-1") {
  let shift = start(stage, { ...options, guided }, 42, 0);
  let cues: Array<Cue> = [];
  const moments: Moments = { pressed: new Map(), arrivedAt: 0, stepOf };
  const to = (next: Shift, now: number) => {
    observe(moments, shift, next, now);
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
    helpAt: () => moments.helpAt,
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

  test("lets her come in for help and again with the drawer, where the guide is for change", () => {
    const g = game(true, "2-1");
    g.answer(1000, false);
    g.answer(2000, false);
    expect(g.cues()).toEqual(["nenek@2400"]);
    expect(g.helpAt()).toBe(2000);
    g.answer(3000, true);
    g.cues();
    g.take(5000);
    expect(g.cues()).toContain(`nenek@${5000 + TAKE_MS + 400}`);
    expect(g.helpAt()).toBe(5000 + TAKE_MS);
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

test("cuesAfter drops one tier of the cake for each of the first three served", () => {
  const shift = start("3-1", options, 42, 0);
  const tiers = (served: number, cake: boolean) =>
    cuesAfter([], { ...shift, served }, { ...shift, served: served + 1 }, 100, cake);
  expect(tiers(0, true)).toEqual([{ id: "tier", variant: 0, at: 100 }]);
  expect(tiers(2, true)).toEqual([{ id: "tier", variant: 2, at: 100 }]);
  expect(tiers(3, true)).toEqual([]);
  expect(tiers(0, false)).toEqual([]);
});

test("dueCues keeps what is to come and drops what is long past", () => {
  const cues: Array<Cue> = [
    { id: "coin", at: 100 },
    { id: "bag", at: 900 },
    { id: "bye", at: 1100 },
  ];
  expect(dueCues(cues, 1000)).toEqual({ due: [cues[1]!], pending: [cues[2]!] });
});

// Coins of 1 for the whole change, which is at most 7 in 2-1.
const paidBack = ({ customer }: Shift) =>
  Array.from({ length: changeDue(customer) }, () => DRAWER[0]!);

describe("giving change", () => {
  // The customer of 2-1, whose money was taken at 1000.
  function taken() {
    const moments: Moments = { pressed: new Map(), arrivedAt: 0, stepOf };
    let shift = start("2-1", options, 42, 0);
    let cues: Array<Cue> = [];
    const to = (next: Shift, now: number) => {
      observe(moments, shift, next, now);
      cues = cuesAfter(cues, shift, next, now);
      shift = next;
    };
    to({ ...shift, customer: { ...shift.customer, phase: "paying" } }, 500);
    to({ ...shift, customer: { ...shift.customer, phase: "change" } }, 1000);
    return {
      to,
      shift: () => shift,
      hud: (now: number) => hudOf(shift, moments, now, false),
      cues: () => cues.map(({ id, at }) => `${id}@${at}`),
    };
  }

  test("opens the drawer a second after the note was taken", () => {
    const g = taken();
    expect(g.hud(1000 + TAKE_MS - 1).step).toBe("take");
    expect(g.hud(1000 + TAKE_MS).step).toBe("open");
  });

  test("says bye after the right change, and shows the handover with no money left", () => {
    const g = taken();
    g.to(expire(g.shift(), 3000).shift, 3000);
    const result = apply(
      g.shift(),
      "money",
      { kind: "giveChange", pieces: paidBack(g.shift()) },
      3000,
    );
    if (!result.ok) {
      throw new Error(result.error);
    }
    g.to(result.value.shift, 3000);
    expect(g.cues()).toEqual(["bye@3400"]);
    expect(g.hud(3000)).toMatchObject({ step: "give", paid: null });
    expect(g.hud(3000 + GIVE_MS).step).toBeUndefined();
  });

  test.each([false, true])(
    "shows the handover while the next one is already in, reduced motion %p",
    (still) => {
      const moments: Moments = { pressed: new Map(), arrivedAt: 0, stepOf };
      let shift = start("2-4", options, 42, 0);
      const to = (next: Shift, now: number) => {
        observe(moments, shift, next, now);
        shift = next;
      };
      to({ ...shift, customer: { ...shift.customer, phase: "change" } }, 1000);
      const result = apply(shift, "money", { kind: "giveChange", pieces: paidBack(shift) }, 3000);
      if (!result.ok) {
        throw new Error(result.error);
      }
      // The right change and the next customer in one update.
      to(expire(result.value.shift, 3000).shift, 3000);
      expect(shift.index).toBe(1);
      expect(moments.departure).toMatchObject({ served: true, changed: true });
      const hud = (now: number) => hudOf(shift, moments, now, still);
      expect(hud(3000)).toMatchObject({ step: "give", talking: true, patience: null });
      const { hold } = moments.departure!;
      expect(hud(3000 + hold).step).toBeUndefined();
      // The handover is over before the items, which come when they always did.
      expect(hold).toBeLessThan(WALK_MS);
      expect(hud(3000 + WALK_MS)).toMatchObject({ stocked: true, patience: 98 });
    },
  );
});
