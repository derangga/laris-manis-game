import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/basket";
import { currentLine, totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { isGuiding } from "../../shift/guide";
import { layoutFor } from "../../shift/layout";
import { cuesAfter, observe } from "../../shift/moments";
import type { Moments } from "../../shift/moments";
import { basketGuide } from "./guide";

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
const guide = (shift: Shift) => basketGuide({ shift }, layout);
const open = (stage: StageId, seed = 42) => start(stage, options, seed, 0);
const scan = (shift: Shift, item: number) => act(shift, { kind: "reveal", item });
const answer = (shift: Shift) =>
  act(shift, { kind: "enterTotal", amount: currentLine(shift.customer).answer });

describe("basketGuide", () => {
  const first = open("4-1");
  const [bundle, one] = first.customer.items;
  const product = m.guide_bundle({ count: 2, price: bundle!.price });
  const added = m.guide_add({ first: 2 * bundle!.price, second: one!.price });

  test("goes from the bundle to the sum, the next item and its sum, then stops", () => {
    expect(guide(first)?.line).toBe(m.guide_scan());
    let shift = scan(first, 0);
    expect(guide(shift)).toEqual({ line: product, at: layout.tips.answer });
    shift = answer(shift);
    expect(guide(shift)?.line).toBe(m.guide_scan_next());
    shift = scan(shift, 1);
    expect(guide(shift)).toEqual({ line: added, at: layout.tips.answer });
    shift = answer(shift);
    expect(guide(shift)).toBeNull();
    expect(isGuiding(shift)).toBe(false);
    expect(guide(answer(scan(shift, 2)))).toBeNull();
  });

  test("follows the receipt when the items are scanned in another order, or all at once", () => {
    const other = scan(first, 2);
    expect(guide(other)).toEqual(guide(first));
    const all = scan(scan(other, 1), 0);
    expect(guide(all)?.line).toBe(product);
    expect(guide(answer(all))?.line).toBe(added);
  });

  test("points between the two queues at the first choice of 4-3, and says no more", () => {
    const shift = open("4-3");
    const step = guide(shift);
    expect(step?.line).toBe(m.guide_queues());
    // Both halves of the choice are buttons, and the middle is where they meet.
    expect(step!.at.x).toBeGreaterThan(layout.feet.x + layout.front / 4);
    expect(step!.at.x).toBeLessThan(layout.scene - (layout.front * 3) / 4);
    let served = act(shift, { kind: "pickQueue", queue: 1 });
    expect(guide(served)).toBeNull();
    expect(isGuiding(served)).toBe(false);
    served = scan(scan(served, 0), 1);
    while (served.customer.phase === "asking") {
      served = answer(served);
    }
    expect(guide(served)).toBeNull();
    expect(guide(open("4-4"))).toBeNull();
  });

  test("leads to the shelf in 4-4 once the missing item is scanned, whichever it is", () => {
    const found = new Set<number>();
    for (let seed = 0; seed < 20; seed++) {
      let shift = act(open("4-4", seed), { kind: "pickQueue", queue: 0 });
      const { item, shelf } = shift.customer.missing!;
      found.add(item);
      expect(guide(shift)).toBeNull();
      // The other item first tells nothing.
      shift = scan(shift, 1 - item);
      expect(guide(shift)).toBeNull();
      shift = scan(shift, item);
      const tag = guide(shift);
      expect(tag?.line).toBe(m.guide_no_price());
      shift = act(shift, { kind: "openShelf" });
      expect(guide(shift)).toBeNull();
      expect(isGuiding(shift)).toBe(true);
      shift = act(shift, { kind: "closeShelf" });
      expect(guide(shift)).toEqual(tag);
      shift = act(shift, { kind: "openShelf" });
      const { kind } = shift.customer.items[item]!;
      shift = act(shift, { kind: "lookUp", item: shelf.findIndex((o) => o.kind === kind) });
      expect(guide(shift)).toBeNull();
      expect(isGuiding(shift)).toBe(false);
    }
    expect([...found].toSorted((a, b) => a - b)).toEqual([0, 1]);
  });

  test("walks in when the scan finds no price, not with the pick", () => {
    const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
    const chosen = open("4-4");
    const picked = act(chosen, { kind: "pickQueue", queue: 0 });
    observe(moments, chosen, picked, 1000);
    expect(moments.helpAt).toBeUndefined();
    const sought = scan(picked, picked.customer.missing!.item);
    observe(moments, picked, sought, 2000);
    expect(moments.helpAt).toBe(2000);
    expect(cuesAfter([], picked, sought, 2000).map(({ id }) => id)).toContain("nenek");
  });

  test("is not there for a change, another customer or a shift that is not guided", () => {
    let shift = first;
    for (let item = 0; item < 3; item++) {
      shift = scan(shift, item);
    }
    shift = answer(answer(answer(shift)));
    expect(shift.customer.phase).toBe("paying");
    expect(guide(shift)).toBeNull();
    const taken = apply(shift, "money", { kind: "takeMoney" }, 1000);
    shift = taken.ok ? taken.value.shift : shift;
    expect(shift.customer.phase).toBe("change");
    expect(isGuiding(shift, "open")).toBe(false);
    expect(guide({ ...first, index: 1 })).toBeNull();
    for (const stage of ["4-1", "4-3"] as const) {
      expect(guide(start(stage, { ...options, guided: false }, 42, 0))).toBeNull();
    }
    const missed = act(scan(first, 0), {
      kind: "enterTotal",
      amount: money(totalOf(first.customer.items)),
    });
    expect(guide(missed)?.line).toBe(product);
  });
});
