import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { expire, start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { m } from "../paraglide/messages.js";
import { guideFor } from "./guide";

const options = { players: "solo", timer: true, patient: false, guided: true } as const;

const act = (shift: Shift, action: Action): Shift => {
  const result = apply(shift, action.kind === "reveal" ? "items" : "money", action, 0);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return result.value.shift;
};

describe("guideFor", () => {
  const first = start("1-1", options, 42, 0);
  const [a, b] = first.customer.items;
  const total = totalOf(first.customer.items);
  const one = act(first, { kind: "reveal", item: 1 });
  const all = act(one, { kind: "reveal", item: 0 });
  const paying = act(all, { kind: "enterTotal", amount: total });

  test("walks the first customer through the five steps", () => {
    expect(guideFor(first, "", true)).toEqual({ line: m.guide_first(), target: 0 });
    // The second item was tapped first, so the hand points at the one left.
    expect(guideFor(one, "", true)).toEqual({ line: m.guide_second(), target: 0 });
    expect(guideFor(all, "", true)).toEqual({
      line: m.guide_total({ first: a!.price, second: b!.price }),
      target: "answer",
    });
    expect(guideFor(all, "1", true)).toEqual({ line: m.guide_ok(), target: "ok" });
    expect(guideFor(paying, "", true)).toEqual({ line: m.guide_money(), target: "money" });
  });

  test("says the first line shorter on a small phone", () => {
    expect(guideFor(first, "", false)?.line).toBe(m.guide_first_short());
  });

  test("points at the answer box again after a wrong total", () => {
    const missed = act(all, { kind: "enterTotal", amount: money(total + 1) });
    expect(guideFor(missed, "", true)?.target).toBe("answer");
  });

  test("is over once the first customer has paid", () => {
    const gone = act(paying, { kind: "takeMoney" });
    expect(guideFor(gone, "", true)).toBeNull();
    expect(guideFor(expire(gone, 60_000).shift, "", true)).toBeNull();
  });

  test("is not there in a shift that is not guided", () => {
    expect(guideFor(start("1-1", { ...options, guided: false }, 42, 0), "", true)).toBeNull();
  });
});
