import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { nextTray } from "@laris/game/bread";
import { currentLine } from "@laris/game/customer";
import { start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { layoutFor } from "../../shift/layout";
import { breadGuide } from "./guide";

const options = { players: "solo", timer: true, patient: false, guided: true } as const;
const layout = layoutFor(844, 390, 1);

const act = (shift: Shift, action: Action): Shift => {
  const seat = action.kind === "enterTotal" ? "money" : "items";
  const result = apply(shift, seat, action, 0);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value.shift;
};
const guide = (shift: Shift, closed = false) => breadGuide({ shift, hud: { closed } }, layout);
const open = (stage: StageId, seed = 42) => start(stage, options, seed, 0);
const answer = (shift: Shift) =>
  act(shift, { kind: "enterTotal", amount: currentLine(shift.customer).answer });
const fill = (shift: Shift) =>
  act(shift, { kind: "fillBox", tray: nextTray(shift.customer) ?? -1 });

describe("breadGuide", () => {
  test("goes from the bread to the answer box in 3-1, and stays after a wrong total", () => {
    const first = open("3-1");
    const [bread] = first.customer.items;
    const { count = 0, price = 0 } = bread ?? {};
    expect(guide(first)?.line).toBe(m.guide_peek({ count }));
    const seen = act(first, { kind: "reveal", item: 0 });
    const sum = { line: m.guide_times({ count, price }), at: layout.tips.answer };
    expect(guide(seen)).toEqual(sum);
    const { answer: right } = currentLine(seen.customer);
    const missed = act(seen, {
      kind: "enterTotal",
      amount: (right + 1) as typeof right,
    });
    expect(guide(missed)).toEqual(sum);
    expect(guide(answer(seen))).toBeNull();
  });

  test("goes from the trays to the box to the answer box in 3-3, and ends with the first sum", () => {
    // One box and two, so a few seeds.
    for (let seed = 0; seed < 20; seed++) {
      let shift = open("3-3", seed);
      const trays = guide(shift);
      expect(trays?.line).toBe(m.guide_pack());
      shift = fill(shift);
      const box = guide(shift);
      expect(box?.line).toBe(m.guide_box());
      // The same place however the boxes fill, so that it tells nothing.
      while (shift.customer.phase === "packing") {
        expect(guide(shift)).toEqual(box);
        shift = fill(shift);
      }
      const full = { line: m.guide_full(), at: layout.tips.answer };
      expect(guide(shift, true)).toEqual({ ...full, at: box!.at });
      expect(guide(shift)).toEqual(full);
      shift = act(shift, { kind: "reveal", item: 0 });
      expect(guide(shift)).toEqual(full);
      expect(guide(answer(shift))).toBeNull();
    }
  });

  test("gives its hand to Nenek after the third tray that did not fit", () => {
    const shift = open("3-3");
    const missed = (misses: number) => {
      const { packing } = shift.customer;
      return guide({
        ...shift,
        customer: { ...shift.customer, packing: packing && { ...packing, misses } },
      });
    };
    expect(missed(2)).not.toBeNull();
    expect(missed(3)).toBeNull();
  });

  test("is only there for the first guided customer", () => {
    const shift = open("3-1");
    expect(guide({ ...shift, index: 1 })).toBeNull();
    expect(guide(start("3-1", { ...options, guided: false }, 42, 0))).toBeNull();
  });
});
