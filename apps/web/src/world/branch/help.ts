// Nenek's help in the branches (system design: Wrong answers). The loose pieces are the bakery's.
import { currentLine, isAnswerShown } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";
import { isHelping } from "../../shift/help";
import type { Drawing, Help } from "../../shift/help";
import { breadHelp } from "../bread/help";
import { boxesOf } from "./belt";

// The places she stops at, from `from` to `to`: the hundreds first, then the tens, then the ones.
function stopsTo(from: number, to: number): ReadonlyArray<number> {
  const stops = [from];
  let at = from;
  for (const size of [100, 10, 1]) {
    const step = Math.trunc((to - at) / size) * size;
    if (step !== 0) {
      at += step;
      stops.push(at);
    }
  }
  return stops;
}

function percentText(percent: number, price: number): string {
  if (percent === 10) {
    return m.nenek_percent_ten();
  }
  if (percent === 25) {
    return m.nenek_quarter({ price, half: price / 2 });
  }
  // An odd number of tens is halved in two parts, as a half price is.
  const first = price - (price % 20);
  const second = price - first;
  return first > 0 && second > 0
    ? m.nenek_half({ first, firstHalf: first / 2, second, secondHalf: second / 2 })
    : m.nenek_fifty({ percent, price });
}

function backText([from = 0, middle = 0, to]: ReadonlyArray<number>): string {
  return to === undefined
    ? m.nenek_back({ from, by: from - middle })
    : m.nenek_back_two({ from, first: from - middle, middle, second: middle - to });
}

function addingText([from = 0, sum = 0, next, last]: ReadonlyArray<number>): string {
  const first = sum - from;
  if (next === undefined) {
    return m.nenek_hint_add({ first: from, second: first });
  }
  const rest =
    last === undefined ? next - sum : m.nenek_and({ first: next - sum, second: last - next });
  return m.nenek_hint_three({ first: from, second: first, sum, third: rest });
}

type Sum = { readonly text: () => string; readonly drawing: Drawing };

// The words of her second step and the drawing of her third. None for the bakery's sums.
function sumHelp(line: Line, wide: boolean): Sum | undefined {
  if (line.op === "%") {
    const { percent, price } = line;
    return { text: () => percentText(percent, price), drawing: { percent, of: price, wide } };
  }
  if (line.op === "-") {
    const [price = 0] = line.parts;
    const steps = stopsTo(price, line.answer);
    return { text: () => backText(steps), drawing: { steps } };
  }
  if (line.op === "shells") {
    return { text: () => m.nenek_shells(), drawing: { shells: line.shells } };
  }
  if (line.op === "+") {
    const [bigger = 0] = line.parts.toSorted((a, b) => b - a);
    const stops = stopsTo(bigger, line.answer);
    // Three jumps do not fit a number line on a small phone.
    const drawing = !wide && stops.length > 3 ? { steps: stops } : { jumps: stops };
    return { text: () => addingText(stops), drawing };
  }
  if (line.op !== "×") {
    return undefined;
  }
  const { boxes } = boxesOf(line.count);
  const { price } = line;
  if (!boxes) {
    return undefined;
  }
  const text = () =>
    boxes > 1
      ? m.nenek_boxes({ boxes, price, product: boxes * price })
      : m.nenek_box_one({ price });
  return { text, drawing: { boxes, price } };
}

// Undefined before she helps.
export function branchHelp(customer: Customer, wide: boolean): Help | undefined {
  if (customer.phase !== "asking" || !isHelping(customer)) {
    return undefined;
  }
  const line = currentLine(customer);
  const sum = sumHelp(line, wide);
  if (!sum) {
    return breadHelp(customer, wide);
  }
  return isAnswerShown(customer)
    ? { kind: "own", drawing: sum.drawing, text: m.nenek_type({ total: line.answer }) }
    : { kind: "own", text: sum.text() };
}
