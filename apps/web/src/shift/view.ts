// The one seam between the shift screen and what draws its shop: ../village/village.ts. A slow phone
// gets it lighter.
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { present } from "../present";
import type { Player } from "../save/check";
import type { Screen as Size } from "../ui/screen";
import type { Goal, Trail } from "../world/basket/queues";
import type { WorldSet } from "../world/set";
import type { Layout, layoutFor } from "./layout";
import type { Moments } from "./moments";

// The scene of one shift on one canvas.
export type Screen = {
  // Takes a new layout, and matches the canvas's drawing to its box.
  resize(layout: Layout): void;
  draw(shift: Shift, moments: Moments, time: number, still: boolean): void;
  dispose(): void;
};

// What the village shows behind a screen that is not a shift.
export type Backdrop = "title" | "cheer" | "closing";
// In the pixels of an approved phone, from its bottom left corner.
type Place = { readonly left: number; readonly bottom: number; readonly width: number };
export type ResultLayout = {
  readonly bubble: Place;
  readonly jar: Place;
  // "Tutup", from the top left corner of the screen.
  readonly sign: { readonly left: number; readonly top: number };
};

// One drawing for the title, the shift and its result, so that nothing starts again between them.
export type Village = {
  // It moves from screen to screen.
  readonly canvas: HTMLCanvasElement;
  readonly layoutFor: typeof layoutFor;
  // Undefined when the canvas cannot draw.
  open(
    canvas: HTMLCanvasElement,
    set: WorldSet,
    stage: StageId,
    layout: Layout,
  ): Screen | undefined;
  // How long one of two queues takes to walk to a place, where a floor has that by its distance.
  readonly walkMs?: ((from: Trail, to: Goal) => number) | undefined;
  // Draws a backdrop until `dispose`, once the canvas is in the page. Undefined when it cannot draw.
  // A result says of which stage and how many were served, for what its world's room shows of them.
  openBackdrop(
    backdrop: Backdrop,
    stage?: StageId,
    served?: number,
  ): { resize(scale: number): void; dispose(): void } | undefined;
  resultLayout(screen: Size): ResultLayout;
  // Builds the renderer now. False when it cannot draw.
  prepare(): boolean;
  // Gives the memory back.
  free(): void;
};

// 3D cannot be drawn here: no WebGL2, or the shader does not build.
export class CannotDraw extends Error {
  override readonly name = "CannotDraw";
}

// A world, or a stage whose room is not that of the other stages of its world.
export type VillageWorld = "1" | "2" | "3" | "4" | "5" | "6-1" | "6-2" | "6-3" | "6-4";
// Those that have a model, whose files ../village/village.ts names.
const WORLDS: ReadonlyArray<VillageWorld> = ["1", "2", "3", "4", "5", "6-1", "6-2", "6-3", "6-4"];
// The one world that is in, or on its way, with the child behind its counter. Each takes over 45 MB.
let loaded:
  | {
      readonly world: VillageWorld;
      readonly child: Player;
      readonly coming: Promise<void>;
      village?: Village;
    }
  | undefined;
// The village of the last shift.
let shown: Village | undefined;
// This phone is slow in 3D, for the rest of this visit.
let slow = false;

// The world to draw this stage in, if it can be drawn.
const worldOf = (stage: StageId): VillageWorld | undefined => {
  if (!("WebGL2RenderingContext" in window)) {
    return undefined;
  }
  // A stage takes the entry with its own name, or else that of its world.
  return (
    WORLDS.find((world) => world === stage) ?? WORLDS.find((world) => stage.startsWith(`${world}-`))
  );
};
// Its village, if it is in.
const villageFor = (stage: StageId) =>
  loaded && loaded.world === worldOf(stage) ? loaded.village : undefined;

export const freeWorld = () => {
  // Or the last shift would keep its model in memory.
  if (shown && shown === loaded?.village) {
    shown = undefined;
  }
  loaded?.village?.free();
  loaded = undefined;
};

// One download for everyone who waits. After a failed one, the next stage that opens tries again.
const loadWorld = (world: VillageWorld, child: Player): Promise<void> => {
  if (loaded?.world === world && loaded.child === child) {
    return loaded.coming;
  }
  // First, so that a phone never holds two.
  freeWorld();
  const load = async () => {
    const { loadVillage } = await import("../village/village");
    const village = await loadVillage(world, child);
    // One that was dropped meanwhile would keep its pictures in memory.
    if (loaded === mine) {
      mine.village = village;
    } else {
      village.free();
    }
  };
  const mine: NonNullable<typeof loaded> = { world, child, coming: load() };
  loaded = mine;
  mine.coming.catch(() => {
    if (loaded === mine) {
      loaded = undefined;
    }
  });
  return mine.coming;
};

// Only downloads the models of a world, so that its first stage finds them on the phone.
const ahead = new Set<VillageWorld>();
export function fetchAhead(stage: StageId): void {
  const world = worldOf(stage);
  if (world && !ahead.has(world)) {
    ahead.add(world);
    void import("../village/village")
      .then(({ fetchWorld }) => fetchWorld(world))
      .catch(() => {
        // The next map tries again.
        ahead.delete(world);
      });
  }
}

// As soon as he is the player, so that the first shift with him finds him without internet.
export function fetchBimo(): void {
  void import("../village/village")
    .then((village) => village.fetchBimo())
    // The shift asks again.
    .catch(() => {});
}

// Must be in before a stage opens: a shift never starts its clock without a picture. A late model is
// waited for, as there is nothing else to show.
export async function loadView(stage: StageId, child: Player): Promise<void> {
  const world = worldOf(stage);
  if (!world) {
    throw new CannotDraw();
  }
  await loadWorld(world, child);
  if (!present(villageFor(stage), "the village of the shift").prepare()) {
    freeWorld();
    throw new CannotDraw();
  }
}

// Whether a new shift is drawn light.
export const lightFor = () => slow;

// Every later shift of the visit starts light.
export function slowDown(): void {
  slow = true;
}

// The village of a new shift.
export function viewFor(stage: StageId): Village {
  shown = present(villageFor(stage), "the village of a shift");
  return shown;
}

// A result looks like the shift before it. Without one, on a dev page, like a new one.
export const endOf = (stage: StageId): Village | undefined => shown ?? villageFor(stage);

// The village for the title, if it is in with this child.
export const titleVillage = (child: Player) =>
  loaded?.child === child ? villageFor("1-1") : undefined;

// Fetches it for the title, and so for the first stage. The title keeps its picture without it.
export async function loadTitleVillage(child: Player): Promise<Village | undefined> {
  const world = worldOf("1-1");
  if (world) {
    await loadWorld(world, child).catch(() => {});
  }
  return titleVillage(child);
}
