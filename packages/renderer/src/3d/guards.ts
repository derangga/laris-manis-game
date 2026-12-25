// Checks of JSON that came from a file.
import type { Vec3, Vec4 } from "./math";

export type Guard<T> = (value: unknown) => value is T;

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;
export const isNumber = (value: unknown): value is number => typeof value === "number";
export const isString = (value: unknown): value is string => typeof value === "string";
export const isListOf =
  <T>(isItem: Guard<T>): Guard<ReadonlyArray<T>> =>
  (value): value is ReadonlyArray<T> =>
    Array.isArray(value) && value.every(isItem);
export const isNumbers = isListOf(isNumber);
export const isVec3 = (value: unknown): value is Vec3 => isNumbers(value) && value.length === 3;
export const isVec4 = (value: unknown): value is Vec4 => isNumbers(value) && value.length === 4;
export const isMissingOr =
  <T>(isValue: Guard<T>): Guard<T | undefined> =>
  (value): value is T | undefined =>
    value === undefined || isValue(value);
export const hasFields =
  <T extends object>(guards: { readonly [K in keyof T]-?: Guard<T[K]> }): Guard<T> =>
  (value): value is T => {
    if (!isObject(value)) {
      return false;
    }
    const fields = new Map<string, unknown>(Object.entries(value));
    return Object.entries<Guard<unknown>>(guards).every(([key, isValue]) =>
      isValue(fields.get(key)),
    );
  };
