import { describe, expect, test } from "bun:test";
import "@laris/game/bread";
import { nextTray, packed } from "@laris/game/bread";
import { customerAt, theBread } from "@laris/game/customer";
import type { BoxAction, Customer } from "@laris/game/customer";
import { boxNow, heard, parcel, solve } from "./packing";
import { layoutFor } from "../../shift/layout";
import type { Moments } from "../../shift/moments";

const pack = (customer: Customer, action: BoxAction): Customer => ({
  ...customer,
  ...theBread().pack(customer, action),
});

function solved(customer: Customer): Customer {
  const action = solve(customer, true);
  if (!action) {
    throw new Error("stuck");
  }
  return pack(customer, action);
}

const orders = Array.from({ length: 200 }, (_, seed) => customerAt("3-3", seed, 0));
const two = orders.find(({ packing }) => packing?.boxes === 2);
if (!two) {
  throw new Error("no order with two boxes");
}

describe("packing", () => {
  test("fills each box to ten, sounds it, and shows the green one", () => {
    let customer = two;
    const sounds: Array<string> = [];
    while (customer.phase === "packing") {
      const action = solve(customer, true);
      if (!action) {
        throw new Error("stuck");
      }
      const next = pack(customer, action);
      const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
      const sound = heard(customer, next, moments, 5);
      sounds.push(sound);
      if (sound === "box") {
        expect(boxNow(next, true).pieces).toHaveLength(10);
        expect(boxNow(next, true).number).toBe(packed(next).full);
        expect(moments.packedAt).toBe(5);
      }
      customer = next;
    }
    expect(sounds.filter((sound) => sound === "box")).toHaveLength(2);
    expect(heard(two, two, { pressed: new Map(), arrivedAt: 0 }, 0)).toBe("tap");
  });

  // Nenek comes after three trays that did not fit, so a dead end must still give them.
  test("has a tray that does not fit in every dead end", () => {
    for (const order of orders) {
      const reach = (customer: Customer) => {
        if (customer.phase !== "packing") {
          return;
        }
        const fits: Array<Customer> = [];
        let refused: BoxAction | undefined;
        customer.packing?.trays.forEach((_, tray) => {
          const change = theBread().pack(customer, { kind: "fillBox", tray });
          if (change?.packing && change.packing.misses > (customer.packing?.misses ?? 0)) {
            refused = { kind: "fillBox", tray };
          } else if (change) {
            fits.push({ ...customer, ...change });
          }
        });
        if (nextTray(customer) === undefined && fits.length === 0) {
          const action = solve(customer, false) ?? refused;
          if (!action) {
            throw new Error("a dead end with no miss");
          }
          const after = pack(customer, action);
          expect(heard(customer, after, { pressed: new Map(), arrivedAt: 0 }, 0)).toBe("slide");
        }
        fits.forEach(reach);
      };
      reach(order);
    }
  });

  test("keeps the closed boxes behind the counter and hands them over with the bag", () => {
    const layout = layoutFor(640, 360, 1);
    let customer = two;
    while (customer.phase === "packing") {
      customer = solved(customer);
    }
    expect(parcel(layout, customer, 0, true, true).gifts).toHaveLength(1);
    expect(parcel(layout, customer, 0, false).gifts).toHaveLength(0);
    expect(parcel(layout, { ...customer, phase: "paying" }, 1, false).gifts).toHaveLength(2);
    const twenty = { ...customer, items: customer.items.map((item) => ({ ...item, count: 20 })) };
    expect(parcel(layout, twenty, 1, false).bag).toBeNull();
    const none = { ...customer, packing: undefined };
    expect(parcel(layout, none, 0, false).bag).toBe(0);
  });
});
