import { DRAWER } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { changeDue, currentLine, isReady } from "@laris/game/customer";
import type { Money } from "@laris/game/money";
import type { Seat, Shift } from "@laris/game/shift";
import type { Offers } from "../dev/panel/hooks";
import { present } from "../present";
import type { PadKey } from "../ui/NumberPad";
import type { lineUp } from "../world/basket/queues";
import type { WorldSet } from "../world/set";

// The dev panel plays through the same calls as a finger, so the rules stay in charge.
export function createAutoplay(on: {
  readonly state: () => { readonly shift: Shift; readonly typed: string };
  // What only a stage with two queues has.
  readonly line: Pick<ReturnType<typeof lineUp>, "toPick"> | undefined;
  readonly set: Pick<WorldSet, "change" | "order">;
  readonly reveal: (item: number) => void;
  readonly act: (seat: Seat, action: Action) => void;
  readonly pickQueue: (queue: 0 | 1) => void;
  // The keys of the pad, from 0 to 9.
  readonly digits: ReadonlyArray<PadKey>;
  readonly press: (key: PadKey) => void;
  readonly update: (changes: { tray: ReadonlyArray<Money> }) => void;
}) {
  const { state, line, set, reveal, act, pickQueue, digits, press, update } = on;
  const fill: NonNullable<Offers["fill"]> = (answer) => {
    if (line && state().shift.customer.phase === "choosing") {
      pickQueue(line.toPick(state().shift, answer(0) === 0));
      return;
    }
    if (state().shift.customer.phase === "packing") {
      // One tray for each press.
      const action = set.order?.solve?.(state().shift.customer, answer(0) === 0);
      if (action) {
        act("items", action);
      }
      return;
    }
    if (state().shift.customer.phase === "change") {
      let left = answer(changeDue(state().shift.customer));
      const pieces: Array<Money> = [];
      for (const piece of DRAWER.toReversed()) {
        for (; left >= piece; left -= piece) {
          pieces.push(piece);
        }
      }
      // On the tray first, so that it shows what was given.
      update({ tray: pieces });
      act("money", { kind: "giveChange", pieces });
      return;
    }
    state().shift.customer.items.forEach((item, i) => {
      const { missing } = state().shift.customer;
      // A second scan of an item with no price would open the shelf in the middle of this.
      if (!item.revealed && !(missing?.item === i && missing.noPrice)) {
        reveal(i);
      }
    });
    const { missing, items } = state().shift.customer;
    const sought = missing && items[missing.item];
    if (missing && sought && !sought.revealed) {
      reveal(missing.item);
      const right = missing.shelf.findIndex(({ kind }) => kind === sought.kind);
      const wrong = answer(0) !== 0;
      act("items", { kind: "lookUp", item: wrong ? (right + 1) % missing.shelf.length : right });
      if (wrong) {
        return;
      }
    }
    const { customer } = state().shift;
    // A reveal was refused, so digits typed now could belong to nobody.
    if (customer.phase !== "asking" || !isReady(customer)) {
      return;
    }
    for (const _ of state().typed) {
      press("del");
    }
    for (const digit of String(answer(currentLine(state().shift.customer).answer))) {
      press(present(digits[Number(digit)], "a digit key"));
    }
  };
  // Only where change is given, and only while it is due.
  const change: NonNullable<Offers["change"]> = (answer) => {
    if (state().shift.customer.phase === "change") {
      fill(answer);
    }
  };
  return { fill, ...(set.change && { change }) };
}
