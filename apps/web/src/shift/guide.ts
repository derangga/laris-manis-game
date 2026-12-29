// What Nenek says and where the tap hand points for the guided first customer of 1-1
// (system design: Learning a new step). All of it comes from the state of the shift. The guide
// for change comes with the set of its world.
import { currentLine } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import type { ChangeStep } from "./moments";

export type GuideStep = {
  readonly line: string;
  // A number is the position of an item on the counter.
  readonly target: number | "answer" | "ok" | "money";
};

// Nenek stands there while there is a new step to teach the first customer: all of 1-1, the open
// drawer where change is new, in the bakery the packing and the first sum, in the minimarket the
// first two sums of 4-1 and the look for a price in 4-4, in the hypermarket each discount, and in
// the branches the percentage, the full boxes and the shells. The choice of 4-3 is the queues' own.
export const isGuiding = (
  { options, index, stage, customer, queues }: Shift,
  step?: ChangeStep,
): boolean => {
  // With two queues, the first one picked.
  if (!options.guided || (queues ? queues.picked !== 1 : index !== 0)) {
    return false;
  }
  const { phase, payment, line, missing, items } = customer;
  if (stage.startsWith("3-")) {
    return phase === "packing" || (phase === "asking" && line === 0);
  }
  if (stage.startsWith("4-")) {
    const sought = !!missing?.noPrice && !items[missing.item]?.revealed;
    return phase === "asking" && (stage === "4-1" ? line < 2 : sought);
  }
  // The pieces to pay for are followed by their multiplication.
  if (stage.startsWith("5-")) {
    return phase === "asking" && ((stage === "5-1" && line === 0) || (stage === "5-2" && line < 2));
  }
  // Only the sum that is new in the stage, and none in 6-4.
  if (stage.startsWith("6-")) {
    if (phase !== "asking") {
      return false;
    }
    const { op } = currentLine(customer);
    return (
      (stage === "6-1" && (op === "%" || op === "-")) ||
      (stage === "6-2" && op === "×") ||
      (stage === "6-3" && op === "shells")
    );
  }
  return payment === null
    ? phase === "asking" || phase === "paying"
    : phase === "change" && step === "open";
};

// `wide` is false on a small phone, where the first line has to be shorter.
export function guideFor(shift: Shift, typed: string, wide: boolean): GuideStep | null {
  if (!isGuiding(shift)) {
    return null;
  }
  const { phase, items } = shift.customer;
  if (phase === "paying") {
    return { line: m.guide_money(), target: "money" };
  }
  const hidden = items.findIndex((item) => !item.revealed);
  if (hidden >= 0) {
    const none = items.every((item) => !item.revealed);
    const first = wide ? m.guide_first() : m.guide_first_short();
    return { line: none ? first : m.guide_second(), target: hidden };
  }
  if (typed !== "") {
    return { line: m.guide_ok(), target: "ok" };
  }
  // shortcut: names two prices, as every order of 1-1. A guide for another stage needs its own line.
  const [first, second] = items;
  return {
    line: m.guide_total({
      first: present(first, "the first item").price,
      second: present(second, "the second item").price,
    }),
    target: "answer",
  };
}
