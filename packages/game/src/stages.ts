import type { Look } from "./customer";
import { money } from "./money";
import type { Money } from "./money";

export type ItemKind =
  | "egg"
  | "noodles"
  | "soap"
  | "soySauce"
  | "banana"
  | "fish"
  | "coconut"
  | "corn"
  | "carrot"
  | "tomato"
  | "chili"
  | "sus"
  | "donat"
  | "cokelat"
  | "tawar"
  | "bolu";

// Both ends are included.
export type Range<T extends number = number> = readonly [min: T, max: T];

// A note the customer may hold, and the totals that go with it.
export type Note = { readonly note: Money; readonly total: Range<Money> };

// World 1 pays the exact total. From World 2 on the customer pays with a note.
type Paying =
  | { readonly total: Range<Money>; readonly notes?: never }
  | { readonly notes: ReadonlyArray<Note>; readonly total?: never };

// From World 3 on several of one kind are bought: a range of pieces for each kind in the order.
type Ordering =
  | (Paying & { readonly items: Range; readonly maxPerKind: number; readonly pieces?: never })
  | {
      readonly pieces: ReadonlyArray<Range>;
      readonly items?: never;
      readonly maxPerKind?: never;
      readonly total?: never;
      readonly notes?: never;
    };

export type Stage = Ordering & {
  // In the order their prices are drawn, so moving one changes every order.
  readonly prices: ReadonlyArray<readonly [kind: ItemKind, price: Range<Money>]>;
  // New in this stage, so they come first, and only once in a shift.
  readonly first?: ReadonlyArray<Look>;
  // Milliseconds, like `now`.
  readonly patience: number;
  readonly length: number;
  // From one customer leaving to the next one arriving.
  readonly gap: number;
  // Customers seen behind the first. Absent: 2.
  readonly waiting?: number;
  // Teaches something new, so the first customer is a guided one until the stage has a star.
  readonly guided?: true;
  // Customers served, for a solo shift.
  readonly minimum: number;
  readonly target: number;
};

const range = (min: number, max: number): Range<Money> => [money(min), money(max)];

const warung: Stage["prices"] = [
  ["egg", range(2, 4)],
  ["noodles", range(3, 5)],
  ["soap", range(4, 6)],
  ["soySauce", range(5, 8)],
];

const market: Stage["prices"] = [
  ["banana", range(6, 9)],
  ["fish", range(7, 9)],
  ["coconut", range(5, 8)],
  ["corn", range(3, 6)],
  ["carrot", range(2, 5)],
  ["tomato", range(2, 5)],
  ["chili", range(1, 3)],
];

// Every bread has one fixed price.
const sus = ["sus", range(2, 2)] as const;
const donat = ["donat", range(3, 3)] as const;
const cokelat = ["cokelat", range(4, 4)] as const;
const tawar = ["tawar", range(5, 5)] as const;
const bolu = ["bolu", range(10, 10)] as const;

const ten: Note = { note: money(10), total: range(3, 9) };
const twenty: Note = { note: money(20), total: range(5, 19) };

const times = { length: 120_000, gap: 2000 };
const shared = { ...times, prices: warung };
// Every customer of the market buys two different items.
const stall = { ...times, prices: market, items: [2, 2] as const, maxPerKind: 1 };

// The times of the bakery: 3-1 and 3-2, then the larger orders of 3-3 and 3-4.
const smallOrders = { gap: 2000, patience: 45_000, length: 120_000 };
const largeOrders = { gap: 2000, patience: 75_000, length: 180_000 };

// The numbers of "Orders in World 1", "Payment and change in World 2", "Orders, boxes and payment
// in World 3" and "Customer targets", so testing can change them here. The largest total and the
// notes of World 3 are in bread.ts.
export const STAGES = {
  "1-1": {
    ...shared,
    items: [2, 2],
    maxPerKind: 1,
    total: range(5, 10),
    patience: 45_000,
    minimum: 2,
    target: 4,
    guided: true,
  },
  "1-2": {
    ...shared,
    items: [3, 3],
    maxPerKind: 1,
    total: range(9, 19),
    patience: 60_000,
    minimum: 2,
    target: 4,
  },
  "1-3": {
    ...shared,
    items: [2, 3],
    maxPerKind: 1,
    total: range(5, 19),
    patience: 35_000,
    gap: 0,
    minimum: 3,
    target: 5,
  },
  // The boss: one regular buys for the whole family.
  "1-4": {
    ...shared,
    items: [5, 5],
    maxPerKind: 2,
    total: range(14, 20),
    patience: 75_000,
    minimum: 2,
    target: 3,
  },
  "2-1": { ...stall, notes: [ten], patience: 45_000, minimum: 2, target: 4, guided: true },
  "2-2": { ...stall, notes: [twenty], patience: 45_000, minimum: 2, target: 4 },
  "2-3": { ...stall, notes: [ten, twenty], patience: 25_000, minimum: 3, target: 5 },
  // The boss: the morning rush.
  "2-4": {
    ...stall,
    notes: [ten, twenty],
    patience: 25_000,
    gap: 0,
    waiting: 4,
    minimum: 3,
    target: 6,
  },
  "3-1": {
    ...smallOrders,
    prices: [sus, tawar, bolu],
    pieces: [[2, 10]],
    first: ["pos"],
    minimum: 2,
    target: 4,
    guided: true,
  },
  "3-2": {
    ...smallOrders,
    prices: [donat, cokelat],
    pieces: [[2, 10]],
    first: ["guru"],
    minimum: 2,
    target: 4,
  },
  "3-3": {
    ...largeOrders,
    prices: [sus, donat, cokelat],
    pieces: [[10, 24]],
    first: ["kribo"],
    minimum: 2,
    target: 3,
    guided: true,
  },
  // The boss: a wedding order.
  "3-4": {
    ...largeOrders,
    prices: [sus, donat, cokelat, tawar],
    pieces: [
      [10, 10],
      [2, 6],
    ],
    first: ["mempelai", "pengantin"],
    minimum: 2,
    target: 3,
  },
} satisfies Record<string, Stage>;

export type StageId = keyof typeof STAGES;

export const isStageId = (value: string): value is StageId => Object.hasOwn(STAGES, value);
