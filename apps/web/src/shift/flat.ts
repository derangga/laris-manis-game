// The 2D view of the shift: scene.ts, drawn by the sprite renderer.
import { createRenderer } from "@laris/renderer/renderer";
import { layoutFor } from "./layout";
import { createScene } from "./scene";
import type { ShiftView } from "./view";

export const flat: ShiftView = {
  layoutFor,
  open(canvas, set, stage, layout) {
    let scene = createScene(layout, set, stage);
    const renderer = createRenderer(canvas, [scene.tiles]);
    if (!renderer) {
      return undefined;
    }
    return {
      resize(next) {
        scene = createScene(next, set, stage);
        renderer.resize(next.scene, next.view.height);
      },
      draw: (shift, moments, time, still) =>
        renderer.draw(scene.frame(shift, moments, time, still)),
      dispose: () => renderer.dispose(),
    };
  },
};
