import { money } from "./money";
import type { Money } from "./money";

export type ItemKind = "egg" | "noodles" | "soap" | "soySauce";

// Both ends are included.
export type Range<T extends number = number> = readonly [min: T, max: T];

export type Stage = {
  readonly prices: Readonly<Record<ItemKind, Range<Money>>>;
  readonly items: Range;
  readonly maxPerKind: number;
  readonly total: Range<Money>;
  // Milliseconds, like `now`.
  readonly patience: number;
  readonly length: number;
  // From one customer leaving to the next one arriving.
  readonly gap: number;
  // Customers served, for a solo shift.
  readonly minimum: number;
  readonly target: number;
};

const range = (min: number, max: number): Range<Money> => [money(min), money(max)];

const prices: Stage["prices"] = {
  egg: range(2, 4),
  noodles: range(3, 5),
  soap: range(4, 6),
  soySauce: range(5, 8),
};

const shared = { prices, length: 120_000, gap: 2000 };

// The numbers of "Orders in World 1" and "Customer targets", so testing can change them here.
export const STAGES = {
  "1-1": {
    ...shared,
    items: [2, 2],
    maxPerKind: 1,
    total: range(5, 10),
    patience: 45_000,
    minimum: 2,
    target: 4,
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
} satisfies Record<string, Stage>;

export type StageId = keyof typeof STAGES;

export const isStageId = (value: string): value is StageId => Object.hasOwn(STAGES, value);
