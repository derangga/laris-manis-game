// What the packing of an order shows (design: BakeryShiftScreen). Pure: the view draws the trays and
// the box, and the village draws the closed boxes and the bag that `holds` counts.
import { nextTray, packed } from "@laris/game/bread";
import type { BoxAction, Customer } from "@laris/game/customer";
import { present } from "../../present";
import { isWaiting } from "../../shift/moments";
import type { Moments } from "../../shift/moments";

const BOX = 10;

// Where the box and the row of trays lie across the screen (mockup's numbers, and bread.css).
export const boxAcross = (wide: boolean) =>
  wide ? { left: 22, width: 446 } : { left: 10, width: 280 };

// Five trays leave 75 for each on a small phone.
export const trayRow = (trays: number, wide: boolean) => ({
  left: wide ? 22 : 4,
  width: Math.min(wide ? 104 : 84, Math.floor((wide ? 440 : 398) / trays) - 4),
});

const packingOf = ({ packing }: Customer) => present(packing, "trays");

// The box on screen. A green one is the last to close, with the trays that closed it.
export function boxNow(customer: Customer, closed: boolean) {
  const { trays, boxes, placed } = packingOf(customer);
  const { full, boxOf } = packed(customer);
  const box = closed ? full - 1 : full;
  return {
    number: Math.min(box + 1, boxes),
    boxes,
    // The kind of each piece in it, in the order they went in.
    pieces: placed
      .filter((at) => boxOf(at) === box)
      .flatMap((at) => {
        const { kind, count } = present(trays[at], "a tray");
        return Array.from({ length: count }, () => kind);
      }),
  };
}

// The sound of what a tray did, and the time a box closed.
export function heard(before: Customer, after: Customer, moments: Moments, at: number) {
  const was = packingOf(before);
  const now = packingOf(after);
  if (now.misses > was.misses) {
    return "slide";
  }
  if (packed(after).full > packed(before).full) {
    moments.packedAt = at;
    return "box";
  }
  return now.placed.length > was.placed.length ? "tray" : "tap";
}

// For the dev panel: a tray that leads on or back, or else one that does not fit.
export function solve(customer: Customer, right: boolean): BoxAction | undefined {
  if (right) {
    const tray = nextTray(customer);
    return tray === undefined ? { kind: "takeBack" } : { kind: "fillBox", tray };
  }
  const { trays, placed } = packingOf(customer);
  const room = BOX - boxNow(customer, false).pieces.length;
  const tray = trays.findIndex(
    ({ kind, count }, at) =>
      !placed.includes(at) && (count > room || kind !== customer.items[0]?.kind),
  );
  return tray < 0 ? undefined : { kind: "fillBox", tray };
}

// Closed boxes and a bag. `green` is there while the trays are: no bag then, and the
// green box is still in front of the player.
export function holds(customer: Customer, green?: boolean) {
  const boxes = customer.packing?.boxes ?? 0;
  if (green !== undefined) {
    return { boxes: customer.packing ? packed(customer).full - (green ? 1 : 0) : 0, bag: false };
  }
  const pieces = customer.items.reduce((sum, { count = 1 }) => sum + count, 0);
  // Until they pay, the boxes are open on the counter. One who gave up takes nothing.
  const closed = !isWaiting(customer) && customer.phase !== "gaveUp";
  return { boxes: closed ? boxes : 0, bag: pieces > boxes * BOX };
}
