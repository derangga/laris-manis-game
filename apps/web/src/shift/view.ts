// The one seam between the shift screen and what draws its scene: ../village/village.ts in 3D, or
// flat.ts in 2D. Worlds 1 to 4 are 3D, unless the address says `?look=2d` or the phone cannot do it.
import type { World } from "@laris/game/progress";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { present } from "../present";
import type { Screen as Size } from "../ui/screen";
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

export type ShiftView = {
  readonly layoutFor: typeof layoutFor;
  // Undefined when the canvas cannot draw.
  open(
    canvas: HTMLCanvasElement,
    set: WorldSet,
    stage: StageId,
    layout: Layout,
  ): Screen | undefined;
  readonly solid?: Solid;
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

// What only 3D has: one drawing for the title, the shift and its result, so that nothing starts again
// between them.
export type Solid = {
  // It moves from screen to screen.
  readonly canvas: HTMLCanvasElement;
  // Draws a backdrop until `dispose`, once the canvas is in the page. Undefined when it cannot draw.
  // A result says of which stage and how many were served, for what its world's room shows of them.
  openBackdrop(
    backdrop: Backdrop,
    stage?: StageId,
    served?: number,
  ): { resize(scale: number): void; dispose(): void } | undefined;
  resultLayout(screen: Size): ResultLayout;
  // Gives the memory back.
  free(): void;
};

// A model that takes longer than this gives a 2D shift.
const LATE_MS = 4000;

// Read once, from the address of the page.
export const asked2d = new URLSearchParams(location.search).get("look") === "2d";
let flat: ShiftView | undefined;
export type SolidWorld = "1" | "2" | "3" | "4";
// The worlds that have a model, whose files ../village/village.ts names.
const SOLID: ReadonlyArray<SolidWorld> = ["1", "2", "3", "4"];
// The one world that is in, or on its way. Each takes over 45 MB.
let solid:
  | { readonly world: SolidWorld; readonly coming: Promise<void>; view?: ShiftView }
  | undefined;
// The view of the last shift.
let shown: ShiftView | undefined;
// 3D is slow or cannot draw here, for the rest of this visit.
let dropped = false;

// The world to draw this stage in, if it is 3D.
const solidWorld = (stage: StageId): SolidWorld | undefined => {
  if (dropped || asked2d || !("WebGL2RenderingContext" in window)) {
    return undefined;
  }
  return SOLID.find((world) => stage.startsWith(`${world}-`));
};
// Its view, if it is in.
const solidFor = (stage: StageId) =>
  solid && solid.world === solidWorld(stage) ? solid.view : undefined;

// The stage of the last shift.
let playing: StageId | undefined;

const freeSolid = () => {
  // Or the last shift would keep its model in memory.
  if (shown && shown === solid?.view) {
    shown = undefined;
  }
  solid?.view?.solid?.free();
  solid = undefined;
};

// With the drawings of the stage's world, which only 2D downloads.
const loadFlat = async (stage: StageId | undefined) => {
  const module = await import("./flat");
  if (stage) {
    await module.loadDrawings(stage);
  }
  flat ??= module.flat;
};

// One download for everyone who waits. After a failed one, the next stage that opens tries again.
const loadWorld = (world: SolidWorld): Promise<void> => {
  if (solid?.world === world) {
    return solid.coming;
  }
  // First, so that a phone never holds two.
  freeSolid();
  const load = async () => {
    const { loadSolid } = await import("../village/village");
    mine.view = await loadSolid(world);
  };
  const mine: NonNullable<typeof solid> = { world, coming: load() };
  solid = mine;
  mine.coming.catch(() => {
    if (solid === mine) {
      solid = undefined;
    }
  });
  return mine.coming;
};

// Rejects when `work` is not done in time.
const within = <T>(ms: number, work: Promise<T>) =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Too late")), ms);
    }),
  ]);

// Only downloads the models of a world, so that its first stage finds them on the phone.
const ahead = new Set<SolidWorld>();
export function fetchAhead({ stages }: World<StageId>): void {
  const world = solidWorld(stages[0]);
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

// Must be in before a stage opens: a shift never starts its clock without a picture.
export async function loadView(stage: StageId): Promise<void> {
  const world = solidWorld(stage);
  if (world) {
    try {
      await within(LATE_MS, loadWorld(world));
      // Another world may have taken its place meanwhile.
      if (solidFor(stage)) {
        return;
      }
    } catch {
      // This stage is 2D. A model that is only late goes on, for the next one.
    }
  }
  await loadFlat(stage);
}

// The view of a new shift. One in 2D has no use for a model. The next 3D stage loads it again, from the
// files that the phone keeps.
export function viewFor(stage: StageId): ShiftView {
  playing = stage;
  shown = present(solidFor(stage) ?? flat, "a view of the shift");
  if (!solidWorld(stage)) {
    freeSolid();
  }
  return shown;
}

// A result looks like the shift before it. Without one, on a dev page, like a new one.
export const endOf = (stage: StageId): Solid | undefined => (shown ?? solidFor(stage))?.solid;

// The village for the title, if it is in.
export const titleSolid = () => solidFor("1-1")?.solid;

// Fetches it for the title, and so for the first stage. The title keeps its picture without it.
export async function loadTitleSolid(): Promise<Solid | undefined> {
  const world = solidWorld("1-1");
  if (world) {
    await loadWorld(world).catch(() => {});
  }
  return titleSolid();
}

// Later shifts are 2D, once the 2D view is in, and the drawings of the stage on the screen. If they
// do not download, 3D stays.
export async function dropSolid(): Promise<void> {
  await loadFlat(playing);
  dropped = true;
}
