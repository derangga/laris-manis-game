// Game money has no unit: a small whole number, 0 or more.
export type Money = number & { readonly __brand: "Money" };

export const isMoney = (value: number): value is Money => Number.isSafeInteger(value) && value >= 0;

export function money(value: number): Money {
  if (!isMoney(value)) {
    throw new Error(`not an amount of money: ${value}`);
  }
  return value;
}
