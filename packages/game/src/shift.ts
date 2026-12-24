import { customerAt, type Customer } from "./customer";
import type { StageId } from "./stages";

export type Seat = "items" | "money";

export type ShiftOptions = {
  readonly players: "solo" | "coop";
  // false: no patience and no shift clock.
  readonly timer: boolean;
  // Nenek's help: patience and shift length x 1.5, rounded up.
  readonly patient: boolean;
  // Solo only: time stands still for the first customer.
  readonly guided: boolean;
};

export type Shift = {
  readonly stage: StageId;
  readonly options: ShiftOptions;
  readonly seed: number;
  readonly startedAt: number;
  // The customer being served is customerAt(stage, seed, index). Those after it are waiting.
  readonly index: number;
  readonly customer: Customer;
  readonly served: number;
  // Customers whose first total was wrong. 0 also means no wrong try at all.
  readonly wrongFirstTries: number;
};

export function start(stage: StageId, options: ShiftOptions, seed: number, now: number): Shift {
  return {
    stage,
    options,
    seed,
    startedAt: now,
    index: 0,
    customer: customerAt(stage, seed, 0),
    served: 0,
    wrongFirstTries: 0,
  };
}
