// The village: one drawing for the title, the shift and its result.
import { addPerson, decodePictures, readLook3 } from "@laris/renderer/look3/model";
import type { Look3Model } from "@laris/renderer/look3/model";
import { createLook3 } from "@laris/renderer/look3/renderer";
import type { Look3Renderer } from "@laris/renderer/look3/renderer";
import { present } from "../present";
import type { Player } from "../save/check";
import { layoutFor } from "../shift/layout";
import { lightFor, slowDown } from "../shift/view";
import type { Village, VillageWorld } from "../shift/view";
import { blocked } from "../turn/portrait";
import bakeryPeople from "../world/bakery-people.glb?url";
import bakery from "../world/bakery.glb?url";
import bali from "../world/bali.glb?url";
import bandung from "../world/bandung.glb?url";
import bimo from "../world/bimo.glb?url";
import branchPeople from "../world/branch-people.glb?url";
import hypermarketPeople from "../world/hypermarket-people.glb?url";
import hypermarket from "../world/hypermarket.glb?url";
import jakarta from "../world/jakarta.glb?url";
import marketPeople from "../world/market-people.glb?url";
import market from "../world/market.glb?url";
import minimarketPeople from "../world/minimarket-people.glb?url";
import minimarket from "../world/minimarket.glb?url";
import village from "../world/village.glb?url";
import yogya from "../world/yogya.glb?url";
import { BAKERY } from "./bakery-place";
import { cameraAt, viewsOf } from "./camera";
import { duskAt, duskOf, backdropCamera, resultLayout, backdropThings } from "./backdrop";
import { BRANCH, JAKARTA } from "./branch-place";
import { loadGround } from "./ground";
import { HYPERMARKET } from "./hypermarket-place";
import { villageLayout } from "./layout";
import { MARKET } from "./market-place";
import { MINIMARKET } from "./minimarket-place";
import { createPace } from "./pace";
import { WARUNG, walkMsOf } from "./places";
import type { Place } from "./places";
import { createThings } from "./things";

// One shop for each city of World 6, with the same people and page.
const SHOP = [
  village,
  marketPeople,
  bakeryPeople,
  minimarketPeople,
  hypermarketPeople,
  branchPeople,
];

// The files of each world, in the order in which each borrows from those before it, and the
// places of its people. A new world also needs its id in ../shift/view.ts.
const WORLDS: Partial<Record<VillageWorld, { files: ReadonlyArray<string>; place: Place }>> = {
  "1": { files: [village], place: WARUNG },
  "2": { files: [village, marketPeople, market], place: MARKET },
  "3": { files: [village, marketPeople, bakeryPeople, bakery], place: BAKERY },
  "4": {
    files: [village, marketPeople, bakeryPeople, minimarketPeople, minimarket],
    place: MINIMARKET,
  },
  "5": {
    files: [village, marketPeople, bakeryPeople, minimarketPeople, hypermarketPeople, hypermarket],
    place: HYPERMARKET,
  },
  "6-1": { files: [...SHOP, bandung], place: BRANCH },
  "6-2": { files: [...SHOP, yogya], place: BRANCH },
  "6-3": { files: [...SHOP, bali], place: BRANCH },
  "6-4": { files: [...SHOP, jakarta], place: JAKARTA },
};

globalThis.loaded?.("village");

// The title and the results move little, so they save the battery.
const FRAME_MS = 1000 / 30;

function villageOf(
  model: Look3Model,
  pictures: ReadonlyArray<ImageBitmap>,
  place: Place,
  floor: Promise<ImageBitmap | undefined>,
): Village {
  const cameras = viewsOf(model, place);
  const canvas = document.createElement("canvas");
  let renderer: Look3Renderer | undefined;
  // The sharp ground, once it is in. After free() it is not kept.
  let sharp: ImageBitmap | undefined;
  let freed = false;
  // For a floor that comes late: a shift draws nothing by itself while its clock stands.
  let repaint: (() => void) | undefined;
  void floor.then((picture) => {
    if (freed) {
      picture?.close();
    } else if (picture) {
      sharp = picture;
      renderer?.ground(picture);
      repaint?.();
    }
  });
  // The screen that draws now.
  let user: symbol | undefined;

  const build = () => {
    try {
      if (!renderer && !freed) {
        renderer = createLook3(canvas, model, pictures, place.site);
        if (sharp) {
          renderer?.ground(sharp);
        }
      }
    } catch {
      // A shader that does not build here. The shop stays closed, and a title or a result goes without.
    }
    return renderer;
  };
  const take = () => {
    const scene = build();
    if (!scene) {
      return undefined;
    }
    const me = Symbol("a screen");
    user = me;
    repaint = undefined;
    const leave = () => {
      // The next screen may have it already, or take it in this same moment.
      queueMicrotask(() => {
        if (user === me) {
          user = undefined;
          repaint = undefined;
          // On the map nobody sees it. One pixel frees the memory of its picture.
          canvas.width = 1;
          canvas.height = 1;
        }
      });
    };
    return { scene, leave };
  };

  return {
    canvas,
    openBackdrop(backdrop, stage, served) {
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
          backdropThings(
            ...([model, backdrop, seconds, still] as const),
            stage && { place, stage, served: served ?? 0 },
          ),
          duskAt(backdrop, seconds, still, duskOf(place, stage)),
        );
      };
      let request = requestAnimationFrame(function frame() {
        request = requestAnimationFrame(frame);
        const now = performance.now();
        // A little early is on time, or a screen of 60 would draw only 20.
        // Behind the turn-phone screen nobody sees it.
        if (!blocked() && now - last > FRAME_MS - 4) {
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
    prepare: () => build() !== undefined,
    free() {
      freed = true;
      sharp?.close();
      sharp = undefined;
      renderer?.dispose();
      renderer = undefined;
      // After the renderer, which needs them to build again after lost graphics.
      for (const picture of pictures) {
        picture.close();
      }
    },
    walkMs: place.queues && walkMsOf(place.queues),
    layoutFor: (...screen) => villageLayout(layoutFor(...screen), model, place),
    open(_canvas, set, stage, first) {
      const taken = take();
      if (!taken) {
        return undefined;
      }
      const { scene, leave } = taken;
      const things = createThings(model, stage, place, set.order?.holds);
      let pace = createPace();
      let layout = first;
      let last: number | undefined;
      // A light shift that is slow goes on as it is.
      let slow = lightFor();
      scene.light(slow);
      return {
        resize(next) {
          layout = next;
          scene.resize();
        },
        draw(shift, moments, time, still) {
          const camera = cameraAt(cameras, shift, moments, time, still);
          const drawn = things(layout, shift, moments, time, still, camera === cameras.work);
          const paint = () => scene.draw(camera, drawn, duskOf(place, stage));
          repaint = paint;
          paint();
          // The game clock stands in a pause, so frames of the same time count for nothing.
          if (!slow && pace(performance.now(), time !== last)) {
            // A monitor may have more pixels than it needs, which go first.
            if (scene.dropPixels()) {
              pace = createPace();
              scene.resize();
              paint();
              last = time;
              return;
            }
            slow = true;
            slowDown();
            scene.light(true);
            // Resizing clears the canvas.
            scene.resize();
            paint();
          }
          last = time;
        },
        dispose: leave,
      };
    },
  };
}

// Tells the loading screen how much of the model is in. Content-Length is of the compressed file.
function counted(response: Response) {
  let bytes = 0;
  const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      globalThis.loaded?.("model", bytes / __VILLAGE_BYTES__);
      controller.enqueue(chunk);
    },
  });
  return response.body ? new Response(response.body.pipeThrough(count)) : response;
}

// A model, or the sharp floor of a world.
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
  const counts = file === village && globalThis.loaded;
  const model = await (counts ? counted(response) : response).arrayBuffer();
  void late?.then(() => fetch(file)).catch(() => {});
  return model;
}

// Worlds share files, and one may be on its way already, for a child who has not tapped a stage yet.
const coming = new Map<string, Promise<ArrayBuffer>>();
const fetchOnce = (file: string): Promise<ArrayBuffer> => {
  let model = coming.get(file);
  if (!model) {
    model = fetchModel(file).finally(() => coming.delete(file));
    coming.set(file, model);
  }
  return model;
};

const worldOf = (world: VillageWorld) => present(WORLDS[world], "the models of a world");

export const fetchWorld = (world: VillageWorld) => Promise.all(worldOf(world).files.map(fetchOnce));
// Bimo's file is in no chain, and only a player who chose him downloads it.
export const fetchBimo = () => fetchOnce(bimo);

// Rejects when a model does not download or cannot be read.
export async function loadVillage(world: VillageWorld, child: Player): Promise<Village> {
  const [files, his] = await Promise.all([
    fetchWorld(world),
    child === "bimo" ? fetchBimo() : undefined,
  ]);
  // Every chain starts with the village, which Bimo's file borrows from.
  const [first, ...rest] = files;
  const start = readLook3(present(first, "the village"));
  let joined: Look3Model = start;
  for (const file of rest) {
    joined = readLook3(file, joined);
  }
  const model = his ? addPerson(joined, start, his) : joined;
  // Never awaited, and asked for once the model is in, so that it takes none of its time.
  const floor = loadGround(world, fetchOnce);
  return villageOf(model, await decodePictures(model), worldOf(world).place, floor);
}
