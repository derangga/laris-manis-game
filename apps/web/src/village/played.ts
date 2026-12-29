// Plays a stage without a screen, for the tests and for design/3d/warung-look-3/scripts/walks.ts.
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/basket";
import "@laris/game/branch";
import "@laris/game/bread";
import "@laris/game/deals";
import { changeDue, currentLine, linesOf, totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { expire, isOver, start } from "@laris/game/shift";
import type { Seat, Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { isStocked, observe, TAKE_MS, WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { searching } from "../world/basket/belt";
import { lineUp } from "../world/basket/queues";
import { heard, solve } from "../world/bread/packing";
import { present } from "../present";
import { piecesFor } from "../world/change/help";
import { stepOf } from "../world/change/step";
import { MINIMARKET } from "./minimarket-place";
import { walkMsOf } from "./places";

// As ../shift/ShiftScreen.tsx has it for a view that is not flat. Only the minimarket has two queues.
const TIMES = { exitMs: 1200, walkMs: walkMsOf(present(MINIMARKET.queues, "its two queues")) };

export type Played = { readonly shift: Shift; readonly moments: Moments; readonly now: number };

/**
 * Every moment of a shift, `frame` ms apart. The first customer is answered at once, the second
 * after two wrong totals (and three times wrong change), and the third waits until their patience is over, again and again.
 * `ahead` starts with a later one of the three. A stage with a guide has it on, as for a new child.
 * In the bakery the second customer also lays a wrong tray. From `quit` ms after a customer came
 * nobody serves them any more, so that they give up wherever the shift then stands.
 */
export function* played(
  frame: number,
  stage: StageId = "1-2",
  ahead: 0 | 1 = 0,
  quit = Infinity,
  // With two queues: whom to pick, and what befalls the shift from outside, before its deadlines.
  queues: {
    readonly pick: 0 | 1 | "turns";
    readonly upset?: (shift: Shift, now: number) => Shift;
  } = { pick: "turns" },
): Generator<Played> {
  const { guided }: Stage = STAGES[stage];
  const options = { players: "solo", timer: true, patient: false, guided: !!guided } as const;
  let shift = start(stage, options, 42, 0);
  const line = (STAGES[stage] as Stage).queues
    ? lineUp(() => {}, { matches: false }, TIMES)
    : undefined;
  const moments: Moments = {
    pressed: new Map(),
    arrivedAt: 0,
    // What the set of a world with change brings.
    ...(/^[23456]-/.test(stage) && { stepOf }),
    ...(line && { line }),
  };
  line?.observe(undefined, shift, 0);
  // Since when the two have been there to choose from.
  let asked = 0;
  let last = 0;
  let touched = 0;
  let slipped = -1;
  const to = (next: Shift, now: number) => {
    if (next !== shift) {
      last = now;
    }
    observe(moments, shift, next, now);
    shift = next;
  };
  for (let now = 0; !isOver(shift) || now - last < 4000; now += frame) {
    to(queues.upset?.(shift, now) ?? shift, now);
    to(expire(shift, now).shift, now);
    const act = (seat: Seat, action: Action) => {
      const result = apply(shift, seat, action, now);
      if (!result.ok) {
        throw new Error(result.error);
      }
      to(result.value.shift, now);
    };
    const { customer, index } = shift;
    const way = (index + ahead) % 3;
    const { phase } = customer;
    const left = (phase === "asking" || phase === "packing") && now - moments.arrivedAt > quit;
    if (phase !== "choosing") {
      asked = now;
    }
    if (line && phase === "choosing") {
      const { picked, fronts } = present(shift.queues, "two queues");
      let turn = queues.pick;
      if (turn === "turns") {
        turn = picked % 2 ? 1 : 0;
      }
      let queue = turn;
      if (!fronts[turn]) {
        queue = turn === 0 ? 1 : 0;
      }
      if (now - asked > 1500 && line.ready(shift, queue, now)) {
        act("items", { kind: "pickQueue", queue });
      }
    } else if (phase === "asking" && searching(customer) !== undefined) {
      // The scan found no price: it is on the shelf.
      if (way < 2 && now - touched > 1500) {
        touched = now;
        const missing = present(customer.missing, "a missing price");
        const { kind } = present(customer.items[missing.item], "the item");
        const item = missing.shelf.findIndex((one) => one.kind === kind);
        act("items", missing.open ? { kind: "lookUp", item } : { kind: "openShelf" });
      }
    } else if (left || shift.startingUntil !== undefined) {
      // Nobody is at the counter, or "Serbu!" holds everything.
    } else if (phase === "packing" && way < 2) {
      if (now - moments.arrivedAt > WALK_MS + 2000 && now - touched > 700) {
        touched = now;
        const wrong = way === 1 && slipped !== index ? solve(customer, false) : undefined;
        slipped = wrong ? index : slipped;
        const action = present(wrong ?? solve(customer, true), "a tray");
        act("items", action);
        heard(customer, shift.customer, moments, now);
      }
    } else if (
      (customer.packing || /^[456]-/.test(stage)) &&
      phase === "asking" &&
      isStocked(moments, now) &&
      way < 2
    ) {
      if (!customer.items.every(({ revealed }) => revealed)) {
        for (const item of customer.items.keys()) {
          act("items", { kind: "reveal", item });
        }
        touched = now;
      } else if (now - touched > 1500) {
        touched = now;
        const { answer } = currentLine(customer);
        if (way === 1 && customer.line === 0 && customer.misses < 2) {
          act("money", { kind: "enterTotal", amount: money(answer + 1) });
        } else {
          if (customer.line === linesOf(customer.items).length - 1) {
            moments.payingAt = now;
          }
          act("money", { kind: "enterTotal", amount: answer });
        }
      }
    } else if (phase === "asking" && isStocked(moments, now) && way < 2) {
      const total = totalOf(customer.items);
      const waited = now - moments.arrivedAt - WALK_MS;
      if (waited > 2000 && !customer.items.every(({ revealed }) => revealed)) {
        for (const item of customer.items.keys()) {
          act("items", { kind: "reveal", item });
        }
        for (let wrong = 0; wrong < way * 2; wrong++) {
          act("money", { kind: "enterTotal", amount: money(total + 1) });
        }
      } else if (waited > 2000 + way * 2000) {
        moments.payingAt = now;
        act("money", { kind: "enterTotal", amount: total });
      }
    } else if (customer.phase === "paying" && now - (moments.payingAt ?? 0) > 1200) {
      act("money", { kind: "takeMoney" });
    } else if (customer.phase === "change") {
      // The right change at once, and from the second customer three wrong ones first.
      const tries = customer.changeMisses;
      if (now - (moments.takenAt ?? 0) > TAKE_MS + 2000 + tries * 1500) {
        const due = changeDue(customer);
        const wrong = way === 1 && tries < 3;
        act("money", { kind: "giveChange", pieces: piecesFor(wrong ? due + 1 : due) });
      }
    }
    yield { shift, moments: { ...moments }, now };
  }
}
