// The village: one drawing for the title, the shift and its result.
import { decodePictures, readLook3 } from "@laris/renderer/look3/model";
import type { Look3Model } from "@laris/renderer/look3/model";
import { createLook3 } from "@laris/renderer/look3/renderer";
import type { Look3Renderer } from "@laris/renderer/look3/renderer";
import { layoutFor } from "../shift/layout";
import { dropSolid } from "../shift/view";
import type { ShiftView, Solid, SolidWorld } from "../shift/view";
import market from "../world/market.glb?url";
import village from "../world/village.glb?url";
import { cameraAt, viewsOf } from "./camera";
import { duskAt, backdropCamera, resultLayout, backdropThings } from "./backdrop";
import { villageLayout } from "./layout";
import { MARKET } from "./market-place";
import { createPace } from "./pace";
import { WARUNG } from "./places";
import type { Place } from "./places";
import { createThings } from "./things";

// The title and the results move little, so they save the battery.
const FRAME_MS = 1000 / 30;

function villageView(
  model: Look3Model,
  pictures: ReadonlyArray<ImageBitmap>,
  place: Place,
): ShiftView {
  const cameras = viewsOf(model, place);
  const canvas = document.createElement("canvas");
  let renderer: Look3Renderer | undefined;
  // The screen that draws now.
  let user: symbol | undefined;

  const take = () => {
    try {
      renderer ??= createLook3(canvas, model, pictures, place.site);
    } catch {
      // A shader that does not build here. The screen is drawn in 2D.
    }
    if (!renderer) {
      return undefined;
    }
    const me = Symbol("a screen");
    user = me;
    const leave = () => {
      // The next screen may have it already, or take it in this same moment.
      queueMicrotask(() => {
        if (user === me) {
          user = undefined;
          // On the map nobody sees it. One pixel frees the memory of its picture.
          canvas.width = 1;
          canvas.height = 1;
        }
      });
    };
    return { scene: renderer, leave };
  };

  const solid: Solid = {
    canvas,
    openBackdrop(backdrop) {
      const taken = take();
      if (!taken) {
        return undefined;
      }
      const { scene, leave } = taken;
      // The shift had its own width.
      canvas.style.width = "";
      const camera = backdropCamera(model);
      const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
      const since = performance.now();
      let last = since;
      const paint = () => {
        const seconds = (last - since) / 1000;
        const still = reducedMotion.matches;
        scene.draw(
          camera,
          backdropThings(model, backdrop, seconds, still),
          duskAt(backdrop, seconds, still),
        );
      };
      let request = requestAnimationFrame(function frame() {
        request = requestAnimationFrame(frame);
        const now = performance.now();
        // A little early is on time, or a screen of 60 would draw only 20.
        if (now - last > FRAME_MS - 4) {
          last = now;
          paint();
        }
      });
      return {
        resize(scale) {
          scene.resize(scale);
          // Resizing cleared the canvas.
          paint();
        },
        dispose() {
          cancelAnimationFrame(request);
          leave();
        },
      };
    },
    resultLayout: (screen) => resultLayout(model, screen),
    free() {
      renderer?.dispose();
      renderer = undefined;
    },
  };

  return {
    solid,
    layoutFor: (...screen) => villageLayout(layoutFor(...screen), model, place),
    open(_canvas, _set, stage, first) {
      const taken = take();
      if (!taken) {
        return undefined;
      }
      const { scene, leave } = taken;
      const things = createThings(model, stage, place);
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
          scene.draw(camera, things(layout, shift, moments, time, still, camera === cameras.work));
          // The game clock stands in a pause, so frames of the same time count for nothing.
          if (!slow && pace(performance.now(), time !== last)) {
            slow = true;
            // This shift goes on in 3D, and the next one is 2D. Without a network it stays 3D.
            dropSolid().catch(() => {});
          }
          last = time;
        },
        dispose: leave,
      };
    },
  };
}

async function fetchModel(file: string): Promise<ArrayBuffer> {
  const { serviceWorker } = navigator;
  // On the first visit the title asks before there is a service worker. Once it is there, it keeps
  // the model for playing offline, from the copy that the browser has.
  const late =
    serviceWorker && !serviceWorker.controller
      ? new Promise((resolve) => {
          serviceWorker.addEventListener("controllerchange", resolve, { once: true });
        })
      : undefined;
  const response = await fetch(file);
  if (!response.ok) {
    throw new Error(`A model did not load: ${response.status}`);
  }
  const model = await response.arrayBuffer();
  void late?.then(() => fetch(file)).catch(() => {});
  return model;
}

// The market's model may be on its way already, for a child who has not tapped a stage yet.
let coming: Promise<ArrayBuffer> | undefined;
export const fetchMarket = () =>
  (coming ??= fetchModel(market).finally(() => {
    coming = undefined;
  }));

// Rejects when a model does not download or cannot be read. The market borrows from the village.
export async function loadSolid(world: SolidWorld): Promise<ShiftView> {
  const [base, own] = await Promise.all([
    fetchModel(village),
    world === "2" ? fetchMarket() : undefined,
  ]);
  const shared = readLook3(base);
  const model = own ? readLook3(own, shared) : shared;
  return villageView(model, await decodePictures(model), own ? MARKET : WARUNG);
}
