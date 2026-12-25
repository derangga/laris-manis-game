// The 3D view of the shift. Only World 1 has a model.
import { viewProjection } from "@laris/renderer/3d/camera";
import { readGlb } from "@laris/renderer/3d/glb";
import type { Model } from "@laris/renderer/3d/glb";
import { createRenderer3d } from "@laris/renderer/3d/renderer";
import { layoutFor } from "../shift/layout";
import { dropSolid } from "../shift/view";
import type { ShiftView } from "../shift/view";
import file from "../world/warung.glb?url";
import { cameraAt, camerasOf } from "./camera";
import { solidLayout } from "./layout";
import { createPace } from "./pace";
import { createThings } from "./things";

export function solidView(model: Model): ShiftView {
  const cameras = camerasOf(model);
  return {
    solid: true,
    layoutFor: (...screen) => solidLayout(layoutFor(...screen), model),
    open(canvas, _set, stage, first) {
      let renderer: ReturnType<typeof createRenderer3d>;
      try {
        renderer = createRenderer3d(canvas, model);
      } catch {
        // A shader that does not build here. The shift is drawn in 2D.
        return undefined;
      }
      if (!renderer) {
        return undefined;
      }
      const things = createThings(model, stage);
      const pace = createPace();
      let layout = first;
      let last: number | undefined;
      let slow = false;
      return {
        resize(next) {
          layout = next;
          renderer.resize();
        },
        draw(shift, moments, time, still) {
          const camera = cameraAt(cameras, shift, moments, time, still);
          renderer.draw(
            viewProjection(camera, { width: layout.scene, height: layout.view.height }),
            things(layout, shift, moments, time, still),
          );
          // The game clock stands in a pause, so frames of the same time count for nothing.
          if (!slow && pace(performance.now(), time !== last)) {
            slow = true;
            // This shift goes on in 3D, and the next one is 2D. Without a network it stays 3D.
            dropSolid().catch(() => {});
          }
          last = time;
        },
        dispose: () => renderer.dispose(),
      };
    },
  };
}

// Rejects when the model does not download or cannot be read.
export async function loadSolid(): Promise<ShiftView> {
  const response = await fetch(file);
  if (!response.ok) {
    throw new Error(`The scene did not load: ${response.status}`);
  }
  const model = readGlb(await response.arrayBuffer());
  // Finds every name the shift asks for, so that a model without one gives 2D now.
  createThings(model, "1-1");
  solidLayout(layoutFor(640, 360, 2), model);
  return solidView(model);
}
