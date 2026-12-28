import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/deals";
import { currentLine } from "@laris/game/customer";
import { start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { isGuiding } from "../../shift/guide";
import { layoutFor } from "../../shift/layout";
import { dealGuide } from "./guide";

const options = { players: "solo", timer: true, patient: false, guided: true } as const;
const layout = layoutFor(640, 360, 3);

const act = (shift: Shift, action: Action): Shift => {
  const seat = action.kind === "enterTotal" ? "money" : "items";
  const result = apply(shift, seat, action, 1000);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value.shift;
};
const guide = (shift: Shift) => dealGuide({ shift }, layout);
const open = (stage: StageId) => start(stage, options, 42, 0);
const scan = (shift: Shift, item: number) => act(shift, { kind: "reveal", item });
const answer = (shift: Shift) =>
  act(shift, { kind: "enterTotal", amount: currentLine(shift.customer).answer });

describe("dealGuide", () => {
  test("teaches the half price of 5-1, from the discounted item to its answer box", () => {
    const first = open("5-1");
    const scanFirst = guide(first);
    expect(scanFirst?.line).toBe(m.guide_half_scan());
    expect(scanFirst!.at.x).toBeLessThan(layout.items[1]!.x);
    let shift = scan(first, 0);
    const { price } = shift.customer.items[0]!;
    expect(guide(shift)).toEqual({ line: m.guide_half({ price }), at: layout.tips.answer });
    shift = answer(shift);
    expect(guide(shift)).toBeNull();
    expect(isGuiding(shift)).toBe(false);
  });

  test("teaches the free pieces of 5-2 and their multiplication", () => {
    const first = open("5-2");
    expect(guide(first)?.line).toBe(m.guide_free_scan());
    let shift = scan(first, 0);
    const { count = 0, price } = shift.customer.items[0]!;
    const free = Math.floor(count / 3);
    // On the box, which the word after it moves to the left.
    const { x, y } = layout.tips.answer;
    expect(guide(shift)).toEqual({ line: m.guide_free({ free }), at: { x: x - 46, y } });
    shift = answer(shift);
    const paid = count - free;
    expect(guide(shift)?.line).toBe(m.guide_free_times({ count: paid, price }));
    shift = answer(shift);
    expect(guide(shift)).toBeNull();
    expect(isGuiding(shift)).toBe(false);
  });

  test("is not there for another customer, stage or a shift that is not guided", () => {
    expect(guide({ ...open("5-1"), index: 1 })).toBeNull();
    expect(guide(open("5-3"))).toBeNull();
    expect(guide(start("5-1", { ...options, guided: false }, 42, 0))).toBeNull();
  });
});
