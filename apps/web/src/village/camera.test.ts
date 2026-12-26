import { expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import type { Action } from "@laris/game/apply";
import { totalOf } from "@laris/game/customer";
import { expire, isOver, start } from "@laris/game/shift";
import type { Seat, Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { readLook3 } from "@laris/renderer/look3/model";
import { isStocked, observe, WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { cameraAt, viewsOf } from "./camera";
import { WARUNG } from "./places";

const cameras = viewsOf(
  readLook3(await Bun.file(new URL("../world/village.glb", import.meta.url)).arrayBuffer()),
  WARUNG,
);
const FRAME = 16;

// Plays a whole shift frame by frame. The child takes `think` ms over an answer and `grab` ms over
// the money, both different for each customer, and now and then lets one give up.
function play(stage: StageId, think: ReadonlyArray<number>, grab: ReadonlyArray<number>) {
  const options = { players: "solo", timer: true, patient: false, guided: false } as const;
  let shift = start(stage, options, 42, 0);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
  const to = (next: Shift, now: number) => {
    observe(moments, shift, next, now);
    shift = next;
  };
  const act = (seat: Seat, action: Action, now: number) => {
    const result = apply(shift, seat, action, now);
    if (!result.ok) {
      throw new Error(result.error);
    }
    to(result.value.shift, now);
  };
  const seen: Array<{ now: number; camera: ReturnType<typeof cameraAt>; counting: boolean }> = [];
  let since = 0;
  for (let now = 0; !isOver(shift) || now - since < 5000; now += FRAME) {
    to(expire(shift, now).shift, now);
    const { customer, index } = shift;
    const here = moments.departure?.index !== index;
    if (here && customer.phase === "asking" && isStocked(moments, now)) {
      if (now - moments.arrivedAt >= WALK_MS + (think[index % think.length] ?? 0)) {
        for (const item of customer.items.keys()) {
          act("items", { kind: "reveal", item }, now);
        }
        moments.payingAt = now;
        act("money", { kind: "enterTotal", amount: totalOf(customer.items) }, now);
        since = now;
      }
    } else if (here && customer.phase === "paying") {
      if (now - (moments.payingAt ?? 0) >= (grab[index % grab.length] ?? 0)) {
        act("money", { kind: "takeMoney" }, now);
        since = now;
      }
    }
    seen.push({
      now,
      camera: cameraAt(cameras, shift, moments, now, false),
      counting:
        moments.departure?.index !== shift.index &&
        shift.customer.phase === "asking" &&
        isStocked(moments, now),
    });
  }
  return seen;
}

test.each(["1-1", "1-2", "1-3", "1-4"] as const)(
  "%s: rests at the work camera while the child counts, and never jumps",
  (stage) => {
    for (const seen of [
      play(stage, [0, 700, 3000, 200_000], [0, 100, 900]),
      play(stage, [50], [16]),
    ]) {
      expect(seen.some(({ counting }) => counting)).toBe(true);
      expect(seen.filter(({ counting, camera }) => counting && camera !== cameras.work)).toEqual(
        [],
      );
      let worst = 0;
      for (const [i, { camera }] of seen.entries()) {
        const before = seen[i - 1]?.camera ?? camera;
        worst = Math.max(
          worst,
          Math.hypot(...camera.position.map((value, axis) => value - before.position[axis]!)),
        );
      }
      // The longest move takes WALK_MS, at most twice as fast in its middle.
      const far = Math.max(
        ...[cameras.pay, cameras.customer].map(({ position }) =>
          Math.hypot(...position.map((value, axis) => value - cameras.work.position[axis]!)),
        ),
      );
      expect(worst).toBeLessThan((2.5 * far * FRAME) / WALK_MS);
    }
  },
);

test("starts at the customers, goes to the money, and watches them go when nobody is next", () => {
  const options = { players: "solo", timer: true, patient: false, guided: false } as const;
  const shift = start("1-1", options, 42, 0);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
  const at = (now: number, still = false) => cameraAt(cameras, shift, moments, now, still);
  expect(at(0)).toBe(cameras.customer);
  expect(at(WALK_MS)).toBe(cameras.work);
  moments.payingAt = 1000;
  expect(at(1000 + WALK_MS)).toBe(cameras.pay);
  moments.departure = {
    index: 0,
    at: 2000,
    hold: 2000,
    served: true,
    total: 8,
    customer: shift.customer,
    changed: false,
    payingAt: 1000,
  };
  expect(at(2000 + WALK_MS)).toBe(cameras.customer);
  // With reduced motion it cuts.
  expect(at(2001, true)).toBe(cameras.customer);
  expect(at(1999, true)).toBe(cameras.pay);
});
