import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import "@laris/game/deals";
import { currentLine, customerAt } from "@laris/game/customer";
import { rushOf } from "@laris/game/rush";
import { expire, nextDeadline, start } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { announced, dealCues, LAND_MS } from "./cues";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;

// Serves or waits out the shift, and notes what was heard and said, in order.
function run(stage: StageId, serve: (index: number) => boolean) {
  let shift: Shift = start(stage, options, 42, 0);
  let now = 0;
  const heard: Array<string> = [];
  const said: Array<string> = [];
  const step = (next: Shift) => {
    heard.push(...dealCues(shift, next, now).map(({ id }) => `${id} ${next.index}`));
    // The same state again makes no sound.
    expect(dealCues(next, next, now)).toEqual([]);
    shift = next;
    const line = announced(shift);
    if (line && line !== said.at(-1)) {
      said.push(line);
    }
  };
  const act = (action: Action) => {
    const seat = action.kind === "enterTotal" || action.kind === "takeMoney" ? "money" : "items";
    const result = apply(shift, seat, action, now);
    if (result.ok) {
      step(result.value.shift);
    }
  };
  while (shift.index < 4) {
    const { customer, startingUntil } = shift;
    if (startingUntil === undefined && serve(shift.index) && customer.phase === "asking") {
      customer.items.forEach((_, item) => act({ kind: "reveal", item }));
      act({ kind: "enterTotal", amount: currentLine(shift.customer).answer });
    } else if (customer.phase === "paying") {
      act({ kind: "takeMoney" });
    } else if (customer.phase === "change") {
      act({ kind: "giveChange", pieces: [] });
      now += 1;
      // Any way out of the change will do here.
      step({
        ...shift,
        customer: { ...shift.customer, phase: "leaving" },
        wait: { kind: "arrival", at: now },
      });
    } else {
      now = nextDeadline(shift)!;
      step(expire(shift, now).shift);
    }
  }
  return { heard, said, shift };
}

describe("the rush of 5-3", () => {
  test.each([
    ["customer 1 is served", () => true],
    ["customer 1 gives up", (index: number) => index > 0],
  ])("is announced and heard once, when %s", (_, serve) => {
    const { heard, said, shift } = run("5-3", serve);
    expect(said).toEqual(["Sebentar lagi ramai!", "Serbu!", "Fiuh, sepi lagi."]);
    expect(heard.filter((id) => !id.startsWith("free"))).toEqual([
      "speaker 0",
      "rush 1",
      "speaker 3",
    ]);
    expect(rushOf(shift)).toBe("over");
  });
});

test("customer 4 who gives up without a scan says goodbye, and not the speaker", () => {
  const begun = start("5-3", options, 42, 0);
  const customer = customerAt("5-3", 42, 3);
  const fourth: Shift = { ...begun, index: 3, customer };
  expect(announced(fourth)).toBe("Fiuh, sepi lagi.");
  expect(announced({ ...fourth, customer: { ...customer, phase: "gaveUp" } })).toBe("");
});

test("a big item is heard as it lands, and free pieces once they are solved", () => {
  const big = start("5-4", options, 42, 0);
  const paying: Shift = { ...big, customer: { ...big.customer, phase: "paying" } };
  expect(dealCues(big, paying, 100)).toEqual([{ id: "heavy", at: 100 + LAND_MS }]);
  const free = start("5-2", options, 42, 0);
  const solved: Shift = { ...free, customer: { ...free.customer, line: 1 } };
  expect(dealCues(free, solved, 0).map(({ id }) => id)).toEqual(["free"]);
  expect(dealCues(solved, { ...solved, customer: { ...solved.customer, line: 2 } }, 0)).toEqual([]);
});
