import { expect, test } from "bun:test";
import { money } from "@laris/game/money";
import type { Report } from "@laris/game/report";
import { m } from "../../paraglide/messages.js";
import { profit, profitSays, ticketFor } from "./report";

const STAGES = ["6-1", "6-2", "6-3", "6-4"] as const;

const report = (sold: number, cost: number, misses = 0, solved = false): Report => ({
  sold: money(sold),
  cost: money(cost),
  profit: money(sold - cost),
  misses,
  solved,
});

test("the ticket goes to the next city, and home after 6-4", () => {
  expect(STAGES.map((stage) => Object.values(ticketFor(stage)).join(" "))).toEqual([
    "Tiket ke Yogyakarta",
    "Tiket ke Bali",
    "Tiket ke Jakarta",
    "Tiket pulang ke Warung",
  ]);
});

test("Nenek asks, then helps in three steps, past a hundred", () => {
  const steps = [0, 1, 2, 3].map((misses) => profitSays("6-4", report(485, 320, misses)));
  expect(steps.map(({ text }) => text)).toEqual([
    "Laku 485, modalnya\u00a0320.\nUntungnya berapa?",
    "Hmm, hitung lagi, ya.",
    "Mulai dari 320. Hitung ke 400, lalu ke 485.",
    "Ketik 165, ya!",
  ]);
  expect(steps[3]).toMatchObject({ drawing: { jumps: [320, 400, 485] } });
});

test("without a hundred between she stops after the tens, or not at all", () => {
  const said = (sold: number, cost: number) => profitSays("6-1", report(sold, cost, 2)).text;
  expect(said(188, 130)).toBe("Mulai dari 130. Hitung ke 180, lalu ke 188.");
  expect(said(120, 80)).toBe("Mulai dari 80. Hitung ke 100, lalu ke 120.");
  expect(said(180, 120)).toBe("Mulai dari 120. Hitung sampai 180.");
  expect(said(44, 30)).toBe("Mulai dari 30. Hitung ke 40, lalu ke 44.");
  expect(said(21, 14)).toBe("Mulai dari 14. Hitung sampai 21.");
});

test("no word of the report says that the first warung is open", () => {
  const words = STAGES.flatMap((stage) => [
    ...[0, 1, 2, 3].map((misses) => profitSays(stage, report(224, 150, misses)).text),
    profitSays(stage, report(224, 150, 0, true)).text,
    ...Object.values(ticketFor(stage)),
    profit.sign(stage),
  ]);
  const board = [m.report_title(), m.report_sold(), m.report_cost(), m.report_profit()];
  expect([...words, ...board].join(" ")).not.toMatch(/buka|masih/i);
});
