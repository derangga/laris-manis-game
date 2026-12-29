import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/branch";
import { currentLine } from "@laris/game/customer";
import { start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { m } from "../../paraglide/messages.js";
import { isGuiding } from "../../shift/guide";
import { layoutFor } from "../../shift/layout";
import { branchRow } from "./belt";
import { branchGuide } from "./guide";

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
const guide = (shift: Shift) => branchGuide({ shift }, layout);
const open = (stage: StageId, seed = 42) => start(stage, options, seed, 0);
const answer = (shift: Shift) =>
  act(shift, { kind: "enterTotal", amount: currentLine(shift.customer).answer });
// On the lower half of the first item of the belt, the only one the guide asks to scan.
const onItem = (shift: Shift) => {
  const [place] = branchRow(shift.customer.items, layout.wide).places;
  const right = place!.group ? 34 : 24;
  return { x: place!.x + place!.width / 2 + right, y: layout.view.height - 62 };
};

// Every line of the guide, up to the first sum it says nothing about.
function steps(first: Shift) {
  expect(guide(first)?.at).toEqual(onItem(first));
  const lines = [guide(first)!.line];
  let shift = act(first, { kind: "reveal", item: 0 });
  for (let step = guide(shift); step; step = guide(shift)) {
    expect(step.at).toEqual(layout.tips.answer);
    lines.push(step.line);
    shift = answer(shift);
  }
  expect(isGuiding(shift)).toBe(false);
  // The other items are scanned and added without her.
  while (shift.customer.phase === "asking") {
    const { item } = currentLine(shift.customer);
    if (item !== undefined && !shift.customer.items[item]!.revealed) {
      shift = act(shift, { kind: "reveal", item });
    }
    expect(guide(shift)).toBeNull();
    shift = answer(shift);
  }
  return lines;
}

const seeds = Array.from({ length: 300 }, (_, seed) => seed);

describe("branchGuide", () => {
  test("teaches the percentage of 6-1, without the new price at 50%", () => {
    const percents = new Set<number>();
    for (const seed of seeds) {
      const first = open("6-1", seed);
      const { percent = 0, price } = first.customer.items[0]!;
      percents.add(percent);
      const part = (price * percent) / 100;
      expect(steps(first)).toEqual([
        m.guide_percent_scan({ percent }),
        ...(percent === 50
          ? [m.guide_percent_half()]
          : [m.guide_percent(), m.guide_percent_new({ price, part })]),
      ]);
    }
    expect([...percents].toSorted((a, b) => a - b)).toEqual([10, 25, 50]);
  });

  test("teaches the full boxes of 6-2, then the loose pieces", () => {
    for (const seed of seeds) {
      const first = open("6-2", seed);
      const { count = 0, price } = first.customer.items[0]!;
      expect(steps(first)).toEqual([
        m.guide_box_scan(),
        m.guide_boxes({ count: count - (count % 10), price }),
        m.guide_loose({ count: count % 10, price }),
      ]);
    }
  });

  test("teaches the shells of 6-3 and never says the price", () => {
    for (const seed of seeds) {
      const first = open("6-3", seed);
      const { shells = 0 } = first.customer.items[0]!;
      const lines = steps(first);
      expect(lines).toEqual([m.guide_shells_scan(), m.guide_shells({ shells })]);
      // The only numbers said are the rate and the shells on the tag.
      expect(lines.join(" ").match(/\d+/g)).toEqual(["5", "1", String(shells)]);
    }
  });

  test("is not there for another customer, stage or a shift that is not guided", () => {
    expect(guide({ ...open("6-1"), index: 1 })).toBeNull();
    for (const seed of seeds) {
      expect(guide(open("6-4", seed))).toBeNull();
    }
    expect(guide(start("6-1", { ...options, guided: false }, 42, 0))).toBeNull();
  });
});
