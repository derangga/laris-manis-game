import { describe, expect, test } from "bun:test";
import "@laris/game/deals";
import { customerAt, linesOf } from "@laris/game/customer";
import type { Customer, Line } from "@laris/game/customer";
import { STAGES } from "@laris/game/stages";
import { dealHelp, halfText } from "./help";

// Every number a hint says.
const said = (text: string) => (text.match(/\d+/g) ?? []).map(Number);
const textOf = (help: ReturnType<typeof dealHelp>) => (help?.kind === "own" ? help.text : "");

describe("a half price", () => {
  const prices = Object.values(STAGES).flatMap((stage) =>
    "deals" in stage
      ? stage.prices.filter(([kind]) => ["bola", "payung", "tas"].includes(kind))
      : [],
  );
  const every = prices.flatMap(([, [least, most]]) =>
    Array.from({ length: (most - least) / 2 + 1 }, (_, i) => least + 2 * i),
  );

  test.each([...new Set([...every, 30])])("half of %i is true and complete", (price) => {
    const text = halfText(price);
    const parts = [...text.matchAll(/Setengah (\d+) itu (\d+)/g)].map(([, whole, half]) => [
      Number(whole),
      Number(half),
    ]);
    if (parts.length === 0) {
      expect(text).toBe(`Bagi ${price} jadi dua, sama banyak.`);
    } else {
      expect(parts.map(([whole, half]) => whole! - 2 * half!)).toEqual([0, 0]);
      expect(parts.reduce((sum, [whole]) => sum + whole!, 0)).toBe(price);
    }
    expect(said(text)).not.toContain(price / 2);
  });

  test("goes tens first, then ones", () => {
    expect(halfText(48)).toBe("Setengah 40 itu 20. Setengah 8 itu 4.");
    expect(halfText(30)).toBe("Setengah 20 itu 10. Setengah 10 itu 5.");
    expect(halfText(18)).toBe("Setengah 10 itu 5. Setengah 8 itu 4.");
    expect(halfText(10)).toBe("Bagi 10 jadi dua, sama banyak.");
  });
});

// Every sum of many orders of the four stages.
const asked: Array<{ customer: Customer; line: Line }> = (["5-1", "5-2", "5-3", "5-4"] as const)
  .flatMap((stage) =>
    Array.from({ length: 40 }, (_, seed) => seed).flatMap((seed) =>
      Array.from({ length: 4 }, (_, index) => customerAt(stage, seed, index)),
    ),
  )
  .flatMap((customer) =>
    linesOf(customer.items).map((line, at) => ({
      line,
      customer: {
        ...customer,
        line: at,
        misses: 2,
        items: customer.items.map((item) => ({ ...item, revealed: true })),
      },
    })),
  );

test("the second help of every sum says no answer, and the third always does", () => {
  for (const { customer, line } of asked) {
    for (const wide of [false, true]) {
      const hint = textOf(dealHelp(customer, wide));
      expect(hint).not.toBe("");
      // The design's lines for a multiplication and the free pieces count in steps and threes.
      if (line.op !== "×" && line.op !== "free") {
        expect(said(hint)).not.toContain(line.answer);
      }
      expect(textOf(dealHelp({ ...customer, misses: 3 }, wide))).toContain(
        `Ketik ${line.answer}, ya!`,
      );
    }
  }
});

test("an addition starts from the bigger number", () => {
  for (const { customer, line } of asked) {
    if (line.op !== "+") {
      continue;
    }
    const [bigger = 0] = line.parts.toSorted((a, b) => b - a);
    expect(said(textOf(dealHelp(customer, false)))[0]).toBe(bigger);
    const third = dealHelp({ ...customer, misses: 3 }, false);
    const drawing = third?.kind === "own" ? third.drawing : undefined;
    const jumps = drawing && "jumps" in drawing ? drawing.jumps : [];
    expect([jumps[0], jumps.at(-1)]).toEqual([bigger, line.answer]);
  }
  expect(asked.some(({ line }) => line.op === "+" && line.parts[0]! < line.parts[1]!)).toBe(true);
});

test("is not there before the second miss", () => {
  expect(dealHelp({ ...asked[0]!.customer, misses: 1 }, false)).toBeUndefined();
});
