import { describe, expect, test } from "bun:test";
import type { Customer } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { answerLine, helpFor } from "./help";

const customer = (
  prices: Array<number>,
  misses: number,
  phase: Customer["phase"] = "asking",
): Customer => ({
  regular: "ibu",
  items: prices.map((price) => ({ kind: "egg", price: money(price), revealed: true })),
  phase,
  line: 0,
  misses,
  worstMisses: 0,
  changeMisses: 0,
  payment: null,
});

describe("helpFor", () => {
  test("gives nothing before the first miss, then a puzzled customer", () => {
    expect(helpFor(customer([3, 4], 0))).toEqual({ kind: "none" });
    expect(helpFor(customer([3, 4], 1))).toEqual({ kind: "puzzled" });
  });

  test.each([
    [[3, 4], "Mulai dari 4. Lalu hitung 3 lagi."],
    [[3, 4, 5], "Mulai dari 5. Tambah 4 jadi 9. Lalu tambah 3."],
    [[2, 10, 9], "Mulai dari 10. Tambah 9 jadi 19. Lalu tambah 2."],
    [[3, 4, 5, 5, 2], "Mulai dari 5. Tambah 5 jadi 10. Lalu tambah sisanya."],
  ])("hints from the largest price of %p", (prices, text) => {
    expect(helpFor(customer(prices, 2))).toEqual({ kind: "hint", text });
  });

  test("shows the blocks in the order of the counter, however many more misses", () => {
    const blocks = { kind: "blocks", prices: [3, 5, 4], answer: 12 } as const;
    expect(helpFor(customer([3, 5, 4], 3))).toEqual(blocks);
    expect(helpFor(customer([3, 5, 4], 9))).toEqual(blocks);
  });

  test.each(["paying", "leaving", "gaveUp"] as const)("is over once they are %s", (phase) => {
    expect(helpFor(customer([3, 4], 3, phase))).toEqual({ kind: "none" });
  });
});

test("asks for the answer in the words that fit the screen", () => {
  expect(answerLine(12, 3, true)).toBe("Jumlahnya 12. Ketik 12, ya!");
  expect(answerLine(12, 3, false)).toBe("Jadi 12.\nKetik 12, ya!");
  expect(answerLine(19, 5, false)).toBe("Ketik 19, ya!");
});
