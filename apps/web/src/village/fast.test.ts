// Served as fast as the rules allow, which the screen does not: then the next one comes while somebody
// is still on the way in.
import { expect, test } from "bun:test";
import { apply, DRAWER } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/basket";
import "@laris/game/bread";
import "@laris/game/deals";
import { changeDue, currentLine } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { expire, isOver, start } from "@laris/game/shift";
import type { Seat, Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { layoutFor } from "../shift/layout";
import { observe } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { solve } from "../world/bread/packing";
import { stepOf } from "../world/change/step";
import { BAKERY } from "./bakery-place";
import { HYPERMARKET } from "./hypermarket-place";
import { MARKET } from "./market-place";
import { standing } from "./measure";
import { MINIMARKET } from "./minimarket-place";
import { readChain } from "./models";
import { createThings } from "./things";

const FRAME = 50;
const options = { players: "solo", timer: true, patient: false, guided: false } as const;

// The next thing that gets on with the order, if anything does.
function move({ customer }: Shift): [Seat, Action] | undefined {
  if (customer.phase === "paying") {
    return ["money", { kind: "takeMoney" }];
  }
  if (customer.phase === "change") {
    let left: number = changeDue(customer);
    const pieces = DRAWER.toReversed().flatMap((piece) => {
      const count = Math.floor(left / piece);
      left -= count * piece;
      return Array.from({ length: count }, () => piece);
    });
    return ["money", { kind: "giveChange", pieces }];
  }
  if (customer.phase === "packing") {
    const action = solve(customer, true);
    return action && ["items", action];
  }
  if (customer.phase !== "asking") {
    return undefined;
  }
  const hidden = customer.items.findIndex((item) => !item.revealed);
  return hidden >= 0
    ? ["items", { kind: "reveal", item: hidden }]
    : ["money", { kind: "enterTotal", amount: money(currentLine(customer).answer) }];
}

test.each([
  ["2-1", MARKET, ["market-people", "market"]],
  ["3-1", BAKERY, ["market-people", "bakery-people", "bakery"]],
  ["4-1", MINIMARKET, ["market-people", "bakery-people", "minimarket-people", "minimarket"]],
  // A queue of one, and a rush.
  [
    "5-3",
    HYPERMARKET,
    ["market-people", "bakery-people", "minimarket-people", "hypermarket-people", "hypermarket"],
  ],
] as const)("in %s nobody jumps as the queue moves on", async (stage: StageId, place, files) => {
  const model = await readChain("village", ...files);
  const things = createThings(model, stage, place);
  const layout = layoutFor(844, 390, 3, (STAGES[stage] as Stage).waiting);
  let shift = start(stage, options, 42, 0);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0, stepOf };
  const to = (next: Shift, now: number) => {
    observe(moments, shift, next, now);
    shift = next;
  };
  let before: ReturnType<typeof standing> = [];
  // How often the queue moved on before the one who came in was there.
  let cut = 0;
  for (let now = 0; !isOver(shift) && now < 30_000; now += FRAME) {
    const came = moments.arrivedAt;
    to(expire(shift, now).shift, now);
    cut += Number(moments.arrivedAt !== came && now - came < 2600);
    // All of one order at once: as they step up, or while the one behind is partly or nearly in.
    const due = now - moments.arrivedAt >= [0, 700, 1900][shift.index % 3]!;
    for (let next = due ? move(shift) : undefined; next; next = move(shift)) {
      const result = apply(shift, ...next, now);
      if (!result.ok) {
        break;
      }
      to(result.value.shift, now);
    }
    const all = standing(model, things(layout, shift, moments, now, false));
    for (const one of before.length > 0 ? all : []) {
      const moved = Math.min(
        ...before
          .filter(({ name }) => name === one.name)
          .map((other) => Math.hypot(one.x - other.x, one.y - other.y)),
      );
      // 7 m in a second is more than anybody walks. One who is new has no place before.
      if (moved !== Infinity) {
        expect(moved, `${one.name} at ${now}`).toBeLessThan(0.35);
      }
    }
    before = all;
  }
  expect(cut).toBeGreaterThan(0);
});
