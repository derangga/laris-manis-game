// The view of stage 1-2 in the village.
import { decodePictures, readLook3 } from "@laris/renderer/look3/model";
import type { Look3Model } from "@laris/renderer/look3/model";
import { createLook3 } from "@laris/renderer/look3/renderer";
import type { Look3Renderer } from "@laris/renderer/look3/renderer";
import { layoutFor } from "../shift/layout";
import { dropSolid } from "../shift/view";
import type { ShiftView } from "../shift/view";
import { cameraAt } from "../shift3d/camera";
import { createPace } from "../shift3d/pace";
import file from "../world/village.glb?url";
import { camerasOf } from "./figures";
import { villageLayout } from "./layout";
import { createThings } from "./things";

function villageView(model: Look3Model, pictures: ReadonlyArray<ImageBitmap>): ShiftView {
  const { wide, count } = camerasOf(model);
  // The camera stands still from the first item to the money.
  const cameras = { customer: wide, work: count, pay: count };
  return {
    solid: true,
    layoutFor: (...screen) => villageLayout(layoutFor(...screen), model),
    open(canvas, _set, stage, first) {
      let renderer: Look3Renderer | undefined;
      try {
        renderer = createLook3(canvas, model, pictures);
      } catch {
        // A shader that does not build here. The shift is drawn in 2D.
      }
      if (!renderer) {
        return undefined;
      }
      const scene = renderer;
      const things = createThings(model, stage);
      const pace = createPace();
      let layout = first;
      let last: number | undefined;
      let slow = false;
      return {
        resize(next) {
          layout = next;
          scene.resize();
        },
        draw(shift, moments, time, still) {
          const camera = cameraAt(cameras, shift, moments, time, still);
          scene.draw(camera, things(layout, shift, moments, time, still, camera === count));
          // The game clock stands in a pause, so frames of the same time count for nothing.
          if (!slow && pace(performance.now(), time !== last)) {
            slow = true;
            // This shift goes on in 3D, and the next one is 2D. Without a network it stays 3D.
            dropSolid().catch(() => {});
          }
          last = time;
        },
        dispose: () => scene.dispose(),
      };
    },
  };
}

// Rejects when the model does not download or cannot be read.
export async function loadSolid(): Promise<ShiftView> {
  const response = await fetch(file);
  if (!response.ok) {
    throw new Error(`The village did not load: ${response.status}`);
  }
  const model = readLook3(await response.arrayBuffer());
  return villageView(model, await decodePictures(model));
}
