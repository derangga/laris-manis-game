// What Nenek says and where the tap hand points for the guided first customer of 1-1
// (game proposal: Learning a new step). All of it comes from the state of the shift. The guide
// for change comes with the set of its world.
import type { Shift } from "@laris/game/shift";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import type { ChangeStep } from "./moments";

export type GuideStep = {
  readonly line: string;
  // A number is the position of an item on the counter.
  readonly target: number | "answer" | "ok" | "money";
};

// Nenek stands there for the whole of this customer. Where change is given, only while the drawer
// is open, as the rest is known.
export const isGuiding = ({ options, index, customer }: Shift, step?: ChangeStep): boolean =>
  options.guided &&
  index === 0 &&
  (customer.payment === null
    ? customer.phase === "asking" || customer.phase === "paying"
    : customer.phase === "change" && step === "open");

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
