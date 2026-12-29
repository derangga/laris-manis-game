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
  | "bolu"
  | "apel"
  | "susu"
  | "biskuit"
  | "tisu"
  | "sampo"
  | "deterjen"
  | "minyak"
  | "beras"
  | "kauskaki"
  | "buku"
  | "kaus"
  | "bola"
  | "payung"
  | "tas"
  | "kipas"
  | "penanak"
  | "jaket"
  | "syal"
  | "bakpia"
  | "kunci"
  | "batik"
  | "gelang"
  | "kain"
  | "bajaj";

// A half price item, or "buy 2, get 1 free".
export type Deal = "half" | "free";

export type Percent = 10 | 25 | 50;

// Both ends are included.
export type Range<T extends number = number> = readonly [min: T, max: T];

// A note the customer may hold, and the totals that go with it.
export type Note = { readonly note: Money; readonly total: Range<Money> };

// World 1 pays the exact total. From World 2 on the customer pays with a note.
type Paying =
  | { readonly total: Range<Money>; readonly notes?: never }
  | { readonly notes: ReadonlyArray<Note>; readonly total?: never };

// From World 3 on several of one kind are bought: a range of pieces for each kind in the order.
// World 4 has one bundle of a kind beside single items. World 5 has one discounted item.
// World 6 has a percentage, full boxes or prices in shells.
type Ordering =
  | (Paying & {
      readonly items: Range;
      readonly maxPerKind: number;
      readonly pieces?: never;
      readonly bundle?: never;
      readonly deals?: never;
      readonly branch?: never;
    })
  | {
      // Pieces in the bundle, and the number of single items beside it.
      readonly bundle: Range;
      readonly singles: number;
      readonly total: Range<Money>;
      readonly items?: never;
      readonly maxPerKind?: never;
      readonly pieces?: never;
      readonly notes?: never;
      readonly deals?: never;
      readonly branch?: never;
    }
  | {
      // One of these is drawn for each order.
      readonly deals: ReadonlyArray<Deal>;
      // Items at the normal price. A big item with "free" has none beside it.
      readonly singles: number;
      // One big item in every order.
      readonly big?: true;
      readonly total: Range<Money>;
      readonly items?: never;
      readonly maxPerKind?: never;
      readonly pieces?: never;
      readonly notes?: never;
      readonly bundle?: never;
      readonly branch?: never;
    }
  | {
      // The kind of sums in the order.
      readonly branch: "percent" | "boxes" | "shells" | "opening";
      readonly total: Range<Money>;
      readonly items?: never;
      readonly maxPerKind?: never;
      readonly pieces?: never;
      readonly notes?: never;
      readonly bundle?: never;
      readonly deals?: never;
    }
  | {
      readonly pieces: ReadonlyArray<Range>;
      readonly items?: never;
      readonly maxPerKind?: never;
      readonly total?: never;
      readonly notes?: never;
      readonly bundle?: never;
      readonly deals?: never;
      readonly branch?: never;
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
  // Two queues, and the player chooses who is next.
  readonly queues?: true;
  // One price of every order is not in the computer, and is looked up on a shelf.
  readonly missing?: true;
  // The customers, by position and both included, for whom the shop fills up once.
  readonly rush?: { readonly from: number; readonly to: number; readonly patience: number };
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

// Sold one at a time, in the minimarket and the hypermarket.
const staples: Stage["prices"] = [
  ["sampo", range(11, 15)],
  ["deterjen", range(12, 17)],
  ["minyak", range(15, 20)],
  ["beras", range(25, 40)],
];

const minimarket: Stage["prices"] = [
  ["apel", range(2, 4)],
  ["susu", range(4, 7)],
  ["biskuit", range(5, 9)],
  ["tisu", range(8, 10)],
  ...staples,
];

// A half price item has an even price, and a big one a step of 5: deals.ts draws them so.
const hypermarket: Stage["prices"] = [
  ["kauskaki", range(2, 5)],
  ["buku", range(2, 6)],
  ["kaus", range(5, 10)],
  ["bola", range(10, 18)],
  ["payung", range(20, 28)],
  ["tas", range(40, 48)],
  ["kipas", range(125, 125)],
  ["penanak", range(110, 140)],
  ...staples,
];

const ten: Note = { note: money(10), total: range(3, 9) };
const twenty: Note = { note: money(20), total: range(5, 19) };

const times = { length: 120_000, gap: 2000 };
const shared = { ...times, prices: warung };
// Every customer of the market buys two different items.
const stall = { ...times, prices: market, items: [2, 2] as const, maxPerKind: 1 };

// The times of the bakery: 3-1 and 3-2, then the larger orders of 3-3 and 3-4.
const smallOrders = { gap: 2000, patience: 45_000, length: 120_000 };
const largeOrders = { gap: 2000, patience: 75_000, length: 180_000 };

const basket = { gap: 2000, length: 180_000, prices: minimarket, minimum: 2, target: 3 };
const deals = { gap: 2000, length: 180_000, patience: 75_000, prices: hypermarket, minimum: 2 };
const branches = { gap: 2000, length: 240_000, minimum: 2, target: 3, guided: true } as const;

// The numbers of "Orders in World 1", "Payment and change in World 2", "Orders, boxes and payment
// in World 3", "Orders and payment in World 4", "Orders and payment in World 5", "Orders and
// payment in World 6" and "Customer targets", so testing can change them here. The largest total
// and the notes of World 3 are in bread.ts, the notes of World 4 in basket.ts, the discounts and
// amounts of World 5 in deals.ts, the percentages, boxes and shells of World 6 in branch.ts.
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
  "4-1": {
    ...basket,
    bundle: [2, 2],
    singles: 2,
    total: range(11, 49),
    patience: 60_000,
    first: ["satpam"],
    guided: true,
  },
  "4-2": {
    ...basket,
    bundle: [2, 5],
    singles: 2,
    total: range(51, 99),
    patience: 75_000,
    first: ["dino"],
  },
  "4-3": {
    ...basket,
    bundle: [2, 5],
    singles: 1,
    total: range(21, 99),
    patience: 75_000,
    first: ["lari"],
    guided: true,
    queues: true,
  },
  // The boss: two queues and a missing price.
  "4-4": {
    ...basket,
    bundle: [2, 5],
    singles: 1,
    total: range(51, 99),
    patience: 75_000,
    first: ["koper", "pantai"],
    guided: true,
    queues: true,
    missing: true,
  },
  "5-1": {
    ...deals,
    deals: ["half"],
    singles: 2,
    total: range(28, 84),
    target: 3,
    first: ["kupon"],
    guided: true,
  },
  "5-2": {
    ...deals,
    deals: ["free"],
    singles: 1,
    total: range(21, 80),
    target: 3,
    first: ["kembar"],
    guided: true,
  },
  "5-3": {
    ...deals,
    deals: ["half"],
    singles: 2,
    total: range(21, 83),
    waiting: 1,
    target: 4,
    first: ["gamer"],
    rush: { from: 1, to: 2, patience: 50_000 },
  },
  // The boss: a midnight sale with big items.
  "5-4": {
    ...deals,
    deals: ["half", "free"],
    singles: 1,
    big: true,
    total: range(114, 199),
    patience: 90_000,
    length: 240_000,
    target: 3,
    first: ["kuat", "piyama"],
  },
  "6-1": {
    ...branches,
    branch: "percent",
    prices: [
      ["jaket", range(80, 120)],
      ["syal", range(40, 60)],
      ["payung", range(20, 28)],
      ["tas", range(40, 48)],
    ],
    total: range(52, 156),
    patience: 90_000,
    first: ["syal"],
  },
  "6-2": {
    ...branches,
    branch: "boxes",
    prices: [
      ["bakpia", range(4, 9)],
      ["kunci", range(3, 6)],
      ["batik", range(60, 100)],
    ],
    total: range(96, 415),
    patience: 105_000,
    first: ["dalang"],
  },
  "6-3": {
    ...branches,
    branch: "shells",
    prices: [
      // In money, as every price here: 10 to 50 shells.
      ["gelang", range(2, 10)],
      ["kain", range(45, 75)],
      ["batik", range(60, 100)],
    ],
    total: range(109, 225),
    patience: 105_000,
    first: ["selancar"],
  },
  // The boss: the grand opening, with no guide.
  "6-4": {
    gap: 2000,
    length: 300_000,
    minimum: 2,
    target: 3,
    branch: "opening",
    prices: [
      ["bakpia", range(4, 9)],
      ["kunci", range(3, 6)],
      ["gelang", range(2, 10)],
      ["jaket", range(80, 120)],
      ["batik", range(60, 100)],
      ["bajaj", range(35, 65)],
    ],
    total: range(102, 485),
    patience: 120_000,
    first: ["konten", "cilik", "syal", "dalang", "selancar"],
  },
} satisfies Record<string, Stage>;

export type StageId = keyof typeof STAGES;

export const isStageId = (value: string): value is StageId => Object.hasOwn(STAGES, value);
