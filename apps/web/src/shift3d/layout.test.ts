import { describe, expect, test } from "bun:test";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import { readGlb } from "@laris/renderer/3d/glb";
import { apply } from "@laris/renderer/3d/math";
import { worldsOf } from "@laris/renderer/3d/pose";
import { layoutFor, SMALLEST } from "../shift/layout";
import { camerasOf } from "./camera";
import { nodeOf, solidLayout } from "./layout";

const model = readGlb(
  await Bun.file(new URL("../world/warung.glb", import.meta.url)).arrayBuffer(),
);
const worlds = worldsOf(model.nodes, new Map());

describe.each([
  [640, 360],
  [844, 390],
  [1024, 768],
])("%i x %i", (screenWidth, screenHeight) => {
  test.each([2, 3, 5])("%i items are easy to tap, and no tag covers one", (count) => {
    const layout = solidLayout(layoutFor(screenWidth, screenHeight, count), model);
    const size = { width: layout.scene, height: layout.view.height };
    const view = viewProjection(camerasOf(model).work, size);
    const smallest = SMALLEST / layout.scale;

    for (const [i, box] of layout.items.entries()) {
      expect(box.width).toBeGreaterThanOrEqual(smallest);
      expect(box.height).toBeGreaterThanOrEqual(smallest);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      const next = layout.items[i + 1];
      if (next) {
        expect(box.x + box.width).toBeLessThanOrEqual(next.x);
      }
      // The tag is 42 high, with 2 of edge, at the bottom of the box. Every good, stood at this
      // slot, ends above it.
      const slot = nodeOf(model, `Slot_${count}_${i + 1}`).translation;
      for (const name of ["Egg", "Noodles", "Soap", "SoySauce"]) {
        const index = model.nodes.indexOf(nodeOf(model, name));
        const { min, max } = model.nodes[index]!.mesh!;
        const [ox, oy, oz] = model.nodes[index]!.translation;
        for (const x of [min[0], max[0]]) {
          for (const z of [min[2], max[2]]) {
            const [wx, wy, wz] = apply(worlds[index]!, [x, min[1], z, 1]);
            const foot = project(
              view,
              [wx - ox + slot[0], wy - oy + slot[1], wz - oz + slot[2]],
              size,
            );
            expect(foot.y).toBeLessThanOrEqual(box.y + box.height - 44 + 1);
          }
        }
      }
    }
  });

  test("everything else is inside the scene, clear of the number panel", () => {
    const layout = solidLayout(layoutFor(screenWidth, screenHeight, 3), model);
    const { scene, view, money, meter, bubble, amount, tips, hint, guide } = layout;
    for (const [x, y] of [
      [money.x, money.y],
      [money.x + money.width, money.y + money.height],
      [meter.x, meter.y],
      [meter.x + (layout.wide ? 90 : 72), meter.y + 24],
      [bubble.x + bubble.maxWidth, bubble.y],
      // PaidAmount is at most 74 wide and 54 high.
      [amount.x + 74, amount.y + 54],
      [tips.money!.x, tips.money!.y],
      [scene - hint.right - hint.maxWidth, guide.bottom],
      [scene - (guide.paying ?? guide.right), guide.bottom],
    ] as const) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(scene);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(view.height);
    }
  });
});
