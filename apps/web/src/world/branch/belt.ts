// The places on the World 6 belt, in design units (design: souvenirSize and BranchShiftScreen), and
// what it says of an item.
import { linesOf } from "@laris/game/customer";
import type { Customer, Item } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";
import { scannerAt } from "../basket/belt";
import { nameIn } from "./goods";

export const PERCENT_MARK = 40;

// The items in one row, each with how far its picture slides to the middle of the scanner.
export function branchRow(items: ReadonlyArray<Pick<Item, "percent">>, wide: boolean) {
  const two = items.length < 3;
  const tight = !wide && !two;
  const narrow = two ? 60 : 54;
  const piece = wide ? 74 : narrow;
  const gapOf = () => {
    if (wide) {
      return two ? 30 : 16;
    }
    return two ? 8 : 4;
  };
  const gap = gapOf();
  const left = wide ? 34 : 4;
  const scanner = scannerAt(wide);
  let x = left;
  const places = items.map(({ percent }) => {
    // Room for the old price beside the new one.
    const marked = tight ? 96 : 104;
    const width = percent ? marked : piece;
    const side = (width - piece) / 2;
    const place = {
      x,
      width,
      piece,
      height: Math.round((piece * 80) / 78),
      // Of the mark, from the right of the item.
      mark: Math.max(-2, side - 14),
      slide: Math.round(scanner.x + scanner.width / 2 - x - width / 2),
    };
    x += width + gap;
    return place;
  });
  return { left, gap, places };
}

// Whether the item's new price is worked out. One who gave up never learns it from the belt.
export function isSolved(
  { phase, line, items }: Pick<Customer, "phase" | "line" | "items">,
  item: number,
): boolean {
  if (phase !== "asking") {
    return phase !== "gaveUp";
  }
  const last = linesOf(items).findLastIndex(
    (one) => one.item === item && (one.op === "%" || one.op === "-"),
  );
  return line > last;
}

export const newPrice = ({ price, percent }: Pick<Item, "price" | "percent">): number =>
  (price * (100 - (percent ?? 0))) / 100;

// Never the price before the scan, nor the new one before `solved`.
export function branchLabel(item: Item, solved: boolean): string {
  const { kind, price, percent, revealed } = item;
  const name = nameIn(kind);
  if (!revealed) {
    return m.basket_scan({ item: name });
  }
  if (!percent) {
    return m.item_price({ item: name, price });
  }
  return solved
    ? m.deal_label_half_solved({ item: name, price, now: newPrice(item) })
    : m.branch_label({ item: name, price, percent });
}
