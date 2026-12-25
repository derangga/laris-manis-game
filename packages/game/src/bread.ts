// The orders of World 3. Loaded only with the bakery, so nothing here is in the first download.
import { addBread, totalOf } from "./customer";
import type { Customer, Item, Order, BoxAction, Packing, Random } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import type { Stage } from "./stages";

// The bakery's totals stay below its largest note.
const MOST_BREAD = 49;
const BREAD_NOTES: ReadonlyArray<Money> = [10, 20, 50].map(money);
const BOX = 10;
// What fits on a small phone.
const MOST_TRAYS = 5;

type Trays = Packing["trays"];

const piecesIn = (trays: Trays): number => trays.reduce((sum, tray) => sum + tray.count, 0);

// A set of trays is a number, with one bit for each position.
const has = (set: number, at: number): boolean => (set & (1 << at)) !== 0;

// Every set of trays of one kind that holds exactly `size` pieces.
const setsOf = (trays: Trays, kind: Item["kind"], size: number): ReadonlyArray<number> =>
  Array.from({ length: 2 ** trays.length }, (_, set) => set).filter((set) => {
    const chosen = trays.filter((_, at) => has(set, at));
    return chosen.every((tray) => tray.kind === kind) && piecesIn(chosen) === size;
  });

// `total` pieces on `parts` trays of 1 to 9.
function cut(total: number, parts: number, random: Random): Array<number> {
  const sizes: Array<number> = [];
  let left = total;
  for (let after = parts - 1; after > 0; after--) {
    const size = random([Math.max(1, left - 9 * after), Math.min(9, left - after)]);
    sizes.push(size);
    left -= size;
  }
  return [...sizes, left];
}

// The first item goes in boxes, and each other item waits whole on one tray.
function splitTrays(items: ReadonlyArray<Item>, random: Random): Trays {
  const [boxed, ...others] = items;
  const { kind, count = 0 } = present(boxed, "a bread");
  const boxes = Math.floor(count / BOX);
  const loose = count % BOX;
  for (;;) {
    const sizes = [
      ...Array.from({ length: boxes }, () => cut(BOX, random([2, 3]), random)).flat(),
      ...(loose > 0 ? cut(loose, random([1, Math.min(2, loose)]), random) : []),
    ];
    const trays = [
      ...sizes.map((size) => ({ kind, count: size })),
      ...others.map((item) => ({ kind: item.kind, count: item.count ?? 1 })),
    ];
    const tens = setsOf(trays, kind, BOX);
    // Never stuck: however the first of two boxes is filled, the trays left fill the second.
    if (
      trays.length <= MOST_TRAYS &&
      (boxes === 1 || tens.every((one) => tens.some((other) => (one & other) === 0)))
    ) {
      const mixed: Array<Trays[number]> = [];
      while (trays.length > 0) {
        mixed.push(...trays.splice(random([0, trays.length - 1]), 1));
      }
      return mixed;
    }
  }
}

type Packed = {
  readonly full: number;
  readonly open: ReadonlyArray<number>;
  // From 0, undefined for a tray that is in no box.
  readonly boxOf: (tray: number) => number | undefined;
};

// The closed boxes and the trays in the open one.
export function packed(customer: Customer): Packed {
  const { trays, placed } = present(customer.packing, "trays");
  const boxes = new Map<number, number>();
  let pieces = 0;
  for (const at of placed) {
    boxes.set(at, Math.floor(pieces / BOX));
    pieces += present(trays[at], "a tray").count;
  }
  const full = Math.floor(pieces / BOX);
  return {
    full,
    open: placed.filter((at) => boxes.get(at) === full),
    boxOf: (tray) => boxes.get(tray),
  };
}

const roomIn = (trays: Trays, open: ReadonlyArray<number>): number =>
  BOX - piecesIn(trays.filter((_, at) => open.includes(at)));

// A tray that still leads to a full box. undefined: what is in the open box is a dead end, or all
// boxes are full.
export function nextTray(customer: Customer): number | undefined {
  const { trays, placed } = present(customer.packing, "trays");
  const { kind } = present(customer.items[0], "a bread");
  const used = placed.reduce((set, at) => set | (1 << at), 0);
  const way = setsOf(trays, kind, roomIn(trays, packed(customer).open)).find(
    (set) => (set & used) === 0,
  );
  return way === undefined ? undefined : trays.findIndex((_, at) => has(way, at));
}

function pack(customer: Customer, action: BoxAction): Partial<Customer> | undefined {
  const packing = present(customer.packing, "trays");
  const { trays, boxes, placed, misses } = packing;
  const { open } = packed(customer);
  if (action.kind === "takeBack") {
    return open.length > 0 ? { packing: { ...packing, placed: placed.slice(0, -1) } } : undefined;
  }
  const tray = trays[action.tray];
  if (!tray || placed.includes(action.tray)) {
    return undefined;
  }
  if (tray.kind !== customer.items[0]?.kind || tray.count > roomIn(trays, open)) {
    return { packing: { ...packing, misses: misses + 1 } };
  }
  const next = [...placed, action.tray];
  const done = piecesIn(trays.filter((_, at) => next.includes(at))) === boxes * BOX;
  return { phase: done ? "asking" : "packing", packing: { ...packing, placed: next } };
}

function pickBread({ prices, pieces }: Extract<Stage, { pieces: object }>, random: Random): Order {
  const items: Array<Item> = [];
  for (const [min, max] of pieces) {
    const left = MOST_BREAD - totalOf(items);
    // Another kind, and one whose fewest pieces still fit.
    const offers = prices.filter(
      ([kind, [price]]) => price * min <= left && items.every((item) => item.kind !== kind),
    );
    const [kind, [price]] = present(offers[random([0, offers.length - 1])], "a bread");
    const count = random([min, Math.min(max, Math.floor(left / price))]);
    items.push({ kind, price, count, revealed: false });
  }
  const total = totalOf(items);
  const payment = present(
    BREAD_NOTES.find((note) => note > total),
    "a note",
  );
  // A stage packs when each of its orders fills a box.
  if ((pieces[0]?.[0] ?? 0) < BOX) {
    return { items, payment };
  }
  const trays = splitTrays(items, random);
  const boxes = Math.floor((items[0]?.count ?? 0) / BOX);
  return { items, payment, phase: "packing", packing: { trays, boxes, placed: [], misses: 0 } };
}

// Registers itself, so that importing this file is all a world or a test has to do.
addBread({ pick: pickBread, pack });
