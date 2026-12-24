import { describe, expect, test } from "bun:test";
import { apply } from "@laris/game/apply";
import { start } from "@laris/game/shift";
import { layoutFor } from "./layout";
import { createScene, GOODBYE_MS, tiles } from "./scene";

const options = { players: "solo", timer: false, patient: false, guided: false } as const;

describe("createScene", () => {
  const shift = start("1-1", options, 42, 0);
  const scene = createScene(layoutFor(640, 360, 2), shift.customer.regular);

  test("draws only tiles that are in the atlas, with one target for each item", () => {
    const sprites = scene.frame(shift, { pressed: new Map() }, 1000, false);
    expect(sprites.every((sprite) => tiles.includes(sprite.tile))).toBe(true);
    expect(scene.targets.items).toHaveLength(2);
  });

  test("leaves the counter empty after the goodbye", () => {
    const counter = scene.frame(shift, { pressed: new Map() }, 0, true).length;
    const left = apply(
      {
        ...shift,
        customer: { ...shift.customer, phase: "paying" },
      },
      "money",
      { kind: "takeMoney" },
      0,
    );
    if (!left.ok) throw new Error(left.error);
    const moments = { pressed: new Map<number, number>(), takenAt: 0 };
    const sprites = scene.frame(left.value.shift, moments, GOODBYE_MS, true);
    // No customer, items or bag.
    expect(sprites.length).toBeLessThan(counter - 10);
  });
});
