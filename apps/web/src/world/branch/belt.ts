// The places on the World 6 belt, in design units (design: souvenirSize and BranchShiftScreen), and
// what it says of an item.
import { linesOf } from "@laris/game/customer";
import type { Customer, Item } from "@laris/game/customer";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { scannerAt } from "../basket/belt";
import { nameIn } from "./goods";

export const PERCENT_MARK = 40;
// The tag of a group: the small picture of one and a price of one digit.
const GROUP_TAG = 62;

// How many full boxes of ten, and how many pieces beside them.
export const boxesOf = (count: number) => ({ boxes: Math.floor(count / 10), loose: count % 10 });

// The width of a loose piece, the four sizes of souvenirSize in design/bundle.js.
function pieceOf(boxes: number, loose: number, wide: boolean) {
  if (boxes) {
    return wide ? 42 : 30;
  }
  if (wide) {
    return loose > 3 ? 54 : 62;
  }
  return loose > 2 ? 40 : 50;
}

// Full boxes of ten, two below and one on top, and beside them the loose pieces, up to three behind
// and two in front. A few bracelets are loose pieces with no box, and 6-4 has no loose piece.
function groupLayout(count: number, wide: boolean) {
  const { boxes, loose } = boxesOf(count);
  const narrowBox = boxes > 1 ? 38 : 52;
  const wideBox = () => present([62, 50, 44][boxes - 1], "the size of a box");
  const sized = () => (wide ? wideBox() : narrowBox);
  const box = boxes ? sized() : 0;
  const piece = pieceOf(boxes, loose, wide);
  const gapByBoxes = wide ? 10 : 5;
  const gap = boxes ? gapByBoxes : 0;
  const step = Math.round(piece * 0.74);
  const columns = loose > 3 ? Math.ceil(loose / 2) : loose;
  const rise = loose > 3 ? Math.round(piece * 0.6) : 0;
  const boxWidth = boxes ? Math.min(boxes, 2) * (box + 2) - 2 : 0;
  const high = Math.round((piece * 80) / 78);
  const boxHigh = Math.round((box * 80) / 78);
  const height = Math.round(Math.max(high + rise, boxes > 2 ? 2 * boxHigh - box * 0.14 : boxHigh));
  const below = height - boxHigh;
  const stacked = [
    { x: 0, y: below },
    { x: box + 2, y: below },
  ].slice(0, boxes);
  const spots = Array.from({ length: loose }, (_, i) => {
    const back = rise > 0 && i < columns;
    const column = back || !rise ? i : i - columns;
    // The shorter front row stands in the middle of the back one.
    const shift = rise && !back ? ((columns - (loose - columns)) * step) / 2 : 0;
    return {
      x: boxWidth + gap + shift + column * step,
      y: height - high - (back ? rise : 0),
    };
  });
  return {
    width: loose ? boxWidth + gap + piece + (columns - 1) * step : boxWidth,
    height,
    piece,
    // The small picture of one, beside the price.
    tagPiece: wide ? 24 : 20,
    box,
    // The top one first, so that the two below stand before it.
    boxes: boxes > 2 ? [{ x: (box + 2) / 2, y: 0 }, ...stacked] : stacked,
    spots,
  };
}

// The items in one row, each with how far its picture slides to the middle of the scanner.
export function branchRow(
  items: ReadonlyArray<Pick<Item, "percent" | "count" | "shells"> & Partial<Pick<Item, "price">>>,
  wide: boolean,
) {
  const inShells = items.some(({ shells }) => shells);
  const two = items.length < 3;
  const tight = !wide && !two;
  const narrow = two ? 60 : 54;
  const single = wide ? 74 : narrow;
  const gapOf = () => {
    if (wide) {
      return two ? 30 : 16;
    }
    // Answer 6 of docs/3d-world-6-plan.md: a shirt of 100 after loose pieces needs 6, a percentage 8.
    if (!inShells && items.some(({ count }) => count) && !items.some(({ percent }) => percent)) {
      return 6;
    }
    return two ? 8 : 4;
  };
  const gap = gapOf();
  const left = wide ? 34 : 4;
  const scanner = scannerAt(wide);
  let x = left;
  const places = items.map(({ percent, count, shells, price }) => {
    const group = count ? groupLayout(count, wide) : undefined;
    const piece = group?.piece ?? single;
    // Room for the old price beside the new one.
    const marked = tight ? 96 : 104;
    const goods = group?.width ?? (percent ? marked : piece);
    // Room for the tags of an order with shells: "[bracelet] 40 [shell]", and a price of 100.
    const shellTag = wide ? 112 : 101;
    const longTag = inShells && (price ?? 0) >= 100 ? 69 : 0;
    // The tag of one box is wider than the box, and nothing starts left of the belt's first item.
    const groupTag = group ? GROUP_TAG : 0;
    const width = Math.max(goods, groupTag, shells ? shellTag : longTag);
    const side = (width - piece) / 2;
    const place = {
      x,
      width,
      piece,
      height: group?.height ?? Math.round((piece * 80) / 78),
      group,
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
    (one) => one.item === item && (one.op === "%" || one.op === "-" || one.op === "shells"),
  );
  return line > last;
}

export const newPrice = ({ price, percent }: Pick<Item, "price" | "percent">): number =>
  (price * (100 - (percent ?? 0))) / 100;

// The number on the scanner: none for shells, where a bare number would read as coins.
export const screenPrice = ({ price, shells }: Pick<Item, "price" | "shells">, solved: boolean) =>
  shells && !solved ? undefined : price;

// The number on the tag: shells until the price in coins is worked out.
export const beltPrice = ({ price, shells }: Pick<Item, "price" | "shells">, solved: boolean) =>
  shells && !solved ? shells : price;

function groupName({ kind, count }: Item): string {
  const goods = nameIn(kind);
  if (!count) {
    return goods;
  }
  const { boxes, loose } = boxesOf(count);
  if (!boxes) {
    return `${count} ${goods}`;
  }
  return loose
    ? m.branch_group({ boxes, loose, item: goods })
    : m.branch_full({ boxes, item: goods });
}

// Never the price before the scan, nor the new one or the one in coins before `solved`.
export function branchLabel(item: Item, solved: boolean): string {
  const { price, shells, percent, count, revealed } = item;
  const name = groupName(item);
  if (!revealed) {
    return m.basket_scan({ item: name });
  }
  const said = shells && !solved ? m.branch_shells({ shells }) : price;
  if (count) {
    return m.branch_group_price({ group: name, price: said });
  }
  if (!percent) {
    return m.item_price({ item: name, price: said });
  }
  return solved
    ? m.deal_label_half_solved({ item: name, price, now: newPrice(item) })
    : m.branch_label({ item: name, price, percent });
}
