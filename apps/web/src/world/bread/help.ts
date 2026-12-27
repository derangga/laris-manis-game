// Nenek's help in the bakery and the minimarket (game proposal: When an answer is wrong).
import { nextTray } from "@laris/game/bread";
import { currentLine, isAnswerShown, totalOf } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";
import { isHelping } from "../../shift/help";
import type { Help } from "../../shift/help";
import { changeHelp, piecesFor } from "../change/help";

// The places she stops on the way up to a note: the next ten first.
export function jumpsTo(from: number, to: number): ReadonlyArray<number> {
  const ten = Math.ceil(from / 10) * 10;
  return ten > from && ten < to ? [from, ten, to] : [from, to];
}

// The places she stops while adding: two sums go tens first, three go one by one.
export function jumpsAdding(parts: ReadonlyArray<number>): ReadonlyArray<number> {
  const [first = 0, second = 0] = parts;
  const rest = second % 10;
  if (parts.length === 2 && second > 10 && rest > 0) {
    return [first, first + second - rest, first + second];
  }
  return parts.map((_, at) => parts.slice(0, at + 1).reduce((sum, part) => sum + part, 0));
}

// Counting in jumps. Full tens are counted by ten. The last number is never said.
function skipText(count: number, price: number, wide: boolean): string {
  const tens = count % 10 === 0;
  const by = tens ? 10 : price;
  const times = tens ? (count * price) / 10 : count;
  if (times === 1) {
    return m.nenek_hint_one();
  }
  if (times === 2) {
    return m.nenek_hint_add({ first: by, second: by });
  }
  const jumps = Array.from({ length: Math.min(3, times - 1) }, (_, i) => (i + 1) * by).join(", ");
  const text = wide ? m.nenek_hint_skip_wide : m.nenek_hint_skip;
  return text({ by, jumps, times });
}

function addText(numbers: ReadonlyArray<number>): string {
  const [first = 0, sum = 0, last] = numbers;
  const second = sum - first;
  if (last !== undefined) {
    return m.nenek_hint_three({ first, second, sum, third: last - sum });
  }
  return second < 10 ? m.nenek_hint_two({ first, second }) : m.nenek_hint_add({ first, second });
}

// The third step: the answer, under the drawing.
function shownText(sum: string, total: number, wide: boolean): string {
  const ask = m.nenek_type({ total });
  return wide ? `${m.nenek_sum({ sum, total })} ${ask}` : `${m.nenek_so({ total })}\n${ask}`;
}

// The one place where the kind of sum chooses the help.
function lineHelp(line: Line, shown: boolean, wide: boolean): Help {
  if (line.op === "×") {
    const { count, price, answer } = line;
    return shown
      ? {
          kind: "own",
          drawing: { count, price },
          text: shownText(`${count} × ${price}`, answer, wide),
        }
      : { kind: "own", text: skipText(count, price, wide) };
  }
  // The discount lines of World 5 have no steps yet: only the answer, so that nobody is stuck.
  if (line.op !== "+") {
    const total = line.answer;
    return shown
      ? { kind: "own", text: `${m.nenek_so({ total })}\n${m.nenek_type({ total })}` }
      : { kind: "none" };
  }
  const { parts } = line;
  const numbers = jumpsAdding(parts);
  return shown
    ? {
        kind: "own",
        drawing: { jumps: numbers },
        text: shownText(parts.join(" + "), line.answer, wide),
      }
    : { kind: "own", text: addText(numbers) };
}

// A tray that leads to 10, or the way back when none does.
function packingHelp(customer: Customer): Help {
  const next = nextTray(customer);
  const count = next === undefined ? undefined : customer.packing?.trays[next]?.count;
  const text = count === undefined ? m.nenek_pack_back() : m.nenek_pack_tray({ count });
  return { kind: "hint", text };
}

// Undefined before she helps. A price is always looked at by the second miss of a sum: the rules
// take no total before that.
export function breadHelp(customer: Customer, wide: boolean): Help | undefined {
  if (!isHelping(customer)) {
    return undefined;
  }
  if (customer.phase === "packing") {
    return packingHelp(customer);
  }
  return customer.phase === "asking"
    ? lineHelp(currentLine(customer), isAnswerShown(customer), wide)
    : undefined;
}

// From a 50 the blocks of World 2 do not fit, so she jumps. A 10 and a 20 keep them.
export function breadChangeHelp(customer: Customer): Help | undefined {
  const help = changeHelp(customer);
  if (!help || (customer.payment ?? 0) < 50) {
    return help;
  }
  const total = totalOf(customer.items);
  const paid = Number(customer.payment);
  const jumps = jumpsTo(total, paid);
  if (help.kind === "count") {
    const drawing = { jumps, give: piecesFor(paid - total) };
    return { kind: "own", drawing, text: m.change_give_line() };
  }
  const [, ten = paid] = jumps;
  return ten < paid ? { kind: "hint", text: m.change_hint_jump({ total, ten, paid }) } : help;
}
