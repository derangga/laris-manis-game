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
  "paid",
  "answer",
  "try",
  "right",
  "stars",
  "gold",
  "served",
  "target",
  "wrongFirstTries",
] as const;

type Cell = string | number | boolean | ReadonlyArray<number> | undefined;
type Cells = Partial<Record<(typeof COLUMNS)[number], Cell>>;
const isFlag = (value: Cell): value is boolean => typeof value === "boolean";

// The values of a shift's start repeat on each of its rows, so that a filter needs one row only.
export function toCsv(events: ReadonlyArray<Row>): string {
  let shift: Cells & { shift: number } = { shift: 0 };
  const rows = events.map((event) => {
    if (event.event === "start") {
      const { seed, timer, guided, help } = event;
      // A spreadsheet reads a bare 1-1 as a date.
      const place =
        { "2": "Pasar", "3": "Toko Roti", "4": "Minimarket", "5": "Hypermarket", "6": "Cabang" }[
          event.stage.charAt(0)
        ] ?? "Warung";
      const stage = `${place} ${event.stage}`;
      shift = { shift: shift.shift + 1, stage, seed, timer, guided, help };
    }
    const row: Cells = { ...event, ...shift, time: Math.round(event.time) };
    // Numbers, names of the game and yes or no only, so nothing needs quotes.
    return COLUMNS.map((column) => {
      const value = row[column];
      if (isFlag(value)) {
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
