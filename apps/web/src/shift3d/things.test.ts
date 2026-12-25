import { expect, test } from "bun:test";
import { expire, start } from "@laris/game/shift";
import { readGlb } from "@laris/renderer/3d/glb";
import { layoutFor } from "../shift/layout";
import { observe, WALK_MS } from "../shift/moments";
import type { Moments } from "../shift/moments";
import { solidLayout } from "./layout";
import { createThings } from "./things";

const model = readGlb(
  await Bun.file(new URL("../world/warung.glb", import.meta.url)).arrayBuffer(),
);
const layout = solidLayout(layoutFor(640, 360, 2), model);
const options = { players: "solo", timer: true, patient: false, guided: false } as const;

test("with reduced motion nothing sways, breathes, blinks, waves or walks", () => {
  const things = createThings(model, "1-1");
  let shift = start("1-1", options, 42, 0);
  const moments: Moments = { pressed: new Map(), arrivedAt: 0 };
  const same = (from: number) => {
    const first = things(layout, shift, moments, from, true);
    for (const later of [1, 100, 350, 1000]) {
      expect(things(layout, shift, moments, from + later, true)).toEqual(first);
    }
    return first;
  };
  same(WALK_MS);
  // The first one gives up, and the line waves at closing time.
  for (const now of [46_000, 120_000]) {
    const next = expire(shift, now).shift;
    observe(moments, shift, next, now);
    shift = next;
    // Their items come a walk later, also with reduced motion.
    same(now + WALK_MS);
  }
  // Without it, they breathe.
  expect(things(layout, shift, moments, 120_500, false)).not.toEqual(
    things(layout, shift, moments, 120_900, false),
  );
});
