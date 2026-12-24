// The log as a spreadsheet: one row for each event.
import type { Row } from "./playtest";

const COLUMNS = [
  "shift",
  "stage",
  "seed",
  "timer",
  "guided",
  "help",
  "event",
  "time",
  "customer",
  "prices",
  "total",
  "answer",
  "try",
  "right",
  "stars",
  "gold",
  "served",
  "target",
  "wrongFirstTries",
] as const;

// The values of a shift's start repeat on each of its rows, so that a filter needs one row only.
export function toCsv(events: ReadonlyArray<Row>): string {
  let shift: Record<string, unknown> = { shift: 0 };
  const rows = events.map((event) => {
    if (event.event === "start") {
      const { seed, timer, guided, help } = event;
      // A spreadsheet reads a bare 1-1 as a date.
      const stage = `Warung ${event.stage}`;
      shift = { shift: Number(shift.shift) + 1, stage, seed, timer, guided, help };
    }
    const row: Record<string, unknown> = { ...event, ...shift, time: Math.round(event.time) };
    // Numbers, names of the game and yes or no only, so nothing needs quotes.
    return COLUMNS.map((column) => {
      const value = row[column];
      if (typeof value === "boolean") {
        return value ? 1 : 0;
      }
      return Array.isArray(value) ? value.join(" ") : (value ?? "");
    }).join(",");
  });
  return [COLUMNS.join(","), ...rows, ""].join("\n");
}

// Digits only, so that no name can get into a file.
export const fileName = (number: string | null): string | undefined =>
  number !== null && /^[0-9]+$/.test(number) ? `anak-${number}.csv` : undefined;
