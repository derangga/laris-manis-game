import { describe, expect, test } from "bun:test";
import "@laris/game/branch";
import { customerAt, linesOf } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { Help } from "../../shift/help";
import { branchHelp } from "./help";

// Every number a hint says.
const said = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const textOf = (help: Help | undefined) => (help?.kind === "own" ? help.text : "");
const drawingOf = (help: Help | undefined) => (help?.kind === "own" ? help.drawing : undefined);

// Every sum of 1,000 orders of the four stages.
const asked: Array<{ customer: Customer; line: Line; at: number }> = (
  ["6-1", "6-2", "6-3", "6-4"] as const
)
  .flatMap((stage) =>
    Array.from({ length: 50 }, (_, seed) => seed).flatMap((seed) =>
      Array.from({ length: 5 }, (_, index) => customerAt(stage, seed, index)),
    ),
  )
  .flatMap((customer) =>
    linesOf(customer.items).map((line, at) => ({
      line,
      at,
      customer: {
        ...customer,
        line: at,
        misses: 2,
        items: customer.items.map((item) => ({ ...item, revealed: true })),
      },
    })),
  );

// Where the drawing ends.
function endOf(drawing: NonNullable<ReturnType<typeof drawingOf>>): number {
  if ("jumps" in drawing || "steps" in drawing) {
    const stops = "jumps" in drawing ? drawing.jumps : drawing.steps;
    expect(stops.slice(1).every((stop, i) => stop !== stops[i])).toBe(true);
    expect(stops.every(Number.isInteger)).toBe(true);
    return stops.at(-1) ?? 0;
  }
  if ("percent" in drawing) {
    return (drawing.of * drawing.percent) / 100;
  }
  if ("shells" in drawing) {
    return drawing.shells / 5;
  }
  if ("boxes" in drawing) {
    return drawing.boxes * 10 * drawing.price;
  }
  return "count" in drawing ? drawing.count * drawing.price : Number.NaN;
}

test("the second help says words without a fraction, and the third ends at the answer", () => {
  for (const { customer, line } of asked) {
    for (const wide of [false, true]) {
      const hint = textOf(branchHelp(customer, wide));
      expect(hint).not.toBe("");
      expect(hint).not.toMatch(/undefined|NaN|\d[.,]\d/);
      const third = branchHelp({ ...customer, misses: 3 }, wide);
      expect(textOf(third)).toContain(`Ketik ${line.answer}, ya!`);
      expect(endOf(drawingOf(third)!)).toBe(line.answer);
    }
  }
});

describe("in words", () => {
  const texts = (op: Line["op"]) =>
    asked.flatMap(({ customer, line }) =>
      line.op === op ? [{ line, hint: textOf(branchHelp(customer, false)) }] : [],
    );

  test("halves and counts back with numbers that add up", () => {
    for (const { line, hint } of texts("%")) {
      const halves = [...hint.matchAll(/Setengah (\d+) itu (\d+)/g)];
      expect(halves.every(([, whole, half]) => Number(whole) === 2 * Number(half))).toBe(true);
      if (line.op === "%" && line.percent === 50 && halves.length > 0) {
        expect(halves.reduce((sum, [, whole]) => sum + Number(whole), 0)).toBe(line.price);
      }
    }
    for (const { line, hint } of texts("-")) {
      const backs = [...hint.matchAll(/mundur (\d+)/g)].map(([, by]) => Number(by));
      expect(said(hint)[0]! - backs.reduce((sum, by) => sum + by, 0)).toBe(line.answer);
    }
  });

  test("adds from the bigger number", () => {
    for (const { customer, line } of asked) {
      if (line.op === "+") {
        const [bigger = 0] = line.parts.toSorted((a, b) => b - a);
        expect(said(textOf(branchHelp(customer, false)))[0]).toBe(bigger);
      }
    }
  });
});

// No order of today adds three places at once, so this one is made up.
test("three jumps are a list on a small phone", () => {
  const items = [
    { kind: "jaket", price: money(600), percent: 50, revealed: true },
    { kind: "tas", price: money(125), revealed: true },
  ] as const;
  const customer = { ...asked[0]!.customer, items, line: 1 };
  expect(textOf(branchHelp(customer, false))).toBe(
    "Mulai dari 300. Tambah 100 jadi 400. Lalu tambah 20 dan 5.",
  );
  const third = { ...customer, misses: 3 };
  expect(drawingOf(branchHelp(third, false))).toEqual({ steps: [300, 400, 420, 425] });
  expect(drawingOf(branchHelp(third, true))).toEqual({ jumps: [300, 400, 420, 425] });
});

// The price in coins of one in shells is the answer to its first sum.
test("no help gives a price in shells before its sum is solved", () => {
  const inShells = asked.filter(({ customer }) => customer.items.some(({ shells }) => shells));
  expect(inShells.length).toBeGreaterThan(0);
  for (const { customer, line, at } of inShells) {
    // So no sum comes before it.
    expect(linesOf(customer.items)[0]?.op).toBe("shells");
    if (at === 0) {
      expect(line.op).toBe("shells");
      expect(branchHelp(customer, false)).toEqual({
        kind: "own",
        text: "Tiap 5 kerang jadi 1. Ada berapa kali 5?",
      });
    }
  }
});

test("is not there before the second miss", () => {
  expect(branchHelp({ ...asked[0]!.customer, misses: 1 }, false)).toBeUndefined();
});
