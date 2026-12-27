// Nenek's help in the hypermarket (game proposal: When an answer is wrong). The multiplication is
// the bakery's, and an addition too, but from the bigger number.
import { currentLine, isAnswerShown } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { isHelping } from "../../shift/help";
import type { Help } from "../../shift/help";
import { addHelp, breadHelp } from "../bread/help";

// Tens first, then ones. 30 is 20 and 10, and 10, 20 and 40 are shared as they are.
export function halfText(price: number): string {
  const ones = price % 10;
  const second = ones === 0 && price > 10 ? price % 20 : ones;
  if (second === 0) {
    return m.nenek_half_share({ price });
  }
  const first = price - second;
  return m.nenek_half({ first, firstHalf: first / 2, second, secondHalf: second / 2 });
}

// Undefined before she helps.
export function dealHelp(customer: Customer, wide: boolean): Help | undefined {
  if (customer.phase !== "asking" || !isHelping(customer)) {
    return undefined;
  }
  const line = currentLine(customer);
  const shown = isAnswerShown(customer);
  const total = line.answer;
  const typed = (first: string) => `${first}\n${m.nenek_type({ total })}`;
  if (line.op === "+") {
    const parts = line.parts.toSorted((a, b) => b - a);
    return addHelp(parts, shown, wide);
  }
  if (line.op === ":") {
    return shown
      ? { kind: "own", drawing: { half: line.price }, text: typed(m.nenek_so({ total })) }
      : { kind: "own", text: halfText(line.price) };
  }
  if (line.op === "free") {
    if (!shown) {
      return { kind: "own", text: m.nenek_free() };
    }
    const { kind } = present(customer.items[line.item], "the free pieces");
    const drawing = { free: line.count, good: kind };
    return { kind: "own", drawing, text: typed(m.nenek_paid({ total })) };
  }
  return breadHelp(customer, wide);
}
