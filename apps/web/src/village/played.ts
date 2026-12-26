// Plays a stage without a screen, for the tests and for design/3d/warung-look-3/scripts/walks.ts.
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { changeDue, totalOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { expire, isOver, start } from "@laris/game/shift";
import type { Seat, Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { isStocked, observe, TAKE_MS, WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { piecesFor } from "../world/change/help";
import { stepOf } from "../world/change/step";

export type Played = { readonly shift: Shift; readonly moments: Moments; readonly now: number };

/**
 * Every moment of a shift, `frame` ms apart. The first customer is answered at once, the second
 * after two wrong totals (and three times wrong change), and the third waits until their patience is over, again and again.
 * `ahead` starts with a later one of the three. A stage with a guide has it on, as for a new child.
 */
export function* played(
  frame: number,
  stage: StageId = "1-2",
  ahead: 0 | 1 = 0,
): Generator<Played> {
  const { guided }: Stage = STAGES[stage];
  const options = { players: "solo", timer: true, patient: false, guided: !!guided } as const;
  let shift = start(stage, options, 42, 0);
  const moments: Moments = {
    pressed: new Map(),
    arrivedAt: 0,
    // What the set of a world with change brings.
    ...(stage.startsWith("2-") && { stepOf }),
  };
  let last = 0;
  const to = (next: Shift, now: number) => {
    if (next !== shift) {
      last = now;
    }
    observe(moments, shift, next, now);
    shift = next;
  };
  for (let now = 0; !isOver(shift) || now - last < 4000; now += frame) {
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
    if (customer.phase === "asking" && isStocked(moments, now) && way < 2) {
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
