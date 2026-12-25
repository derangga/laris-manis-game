// The one seam between the shift screen and what draws its scene: ../village/village.ts in 3D, or
// flat.ts in 2D. World 1 is 3D, unless the address says `?look=2d` or the phone cannot do it.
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
  openBackdrop(backdrop: Backdrop): { resize(scale: number): void; dispose(): void } | undefined;
  resultLayout(screen: Size): ResultLayout;
  // Gives the memory back.
  free(): void;
};

// A model that takes longer than this gives a 2D shift.
const LATE_MS = 4000;

// Read once, from the address of the page.
export const asked2d = new URLSearchParams(location.search).get("look") === "2d";
let flat: ShiftView | undefined;
let solid: ShiftView | undefined;
// The view of the last shift.
let shown: ShiftView | undefined;
// The village on its way.
let coming: Promise<void> | undefined;
// 3D is slow or cannot draw here, for the rest of this visit.
let dropped = false;

const wantsSolid = (stage: StageId) =>
  !dropped && !asked2d && "WebGL2RenderingContext" in window && stage.startsWith("1-");

const loadFlat = async () => {
  flat ??= (await import("./flat")).flat;
};

// One download for everyone who waits. After a failed one, the next stage that opens tries again.
const loadVillage = () =>
  (coming ??= (async () => {
    try {
      solid = await (await import("../village/village")).loadSolid();
    } catch (error) {
      coming = undefined;
      throw error;
    }
  })());

// Rejects when `work` is not done in time.
const within = <T>(ms: number, work: Promise<T>) =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Too late")), ms);
    }),
  ]);

// Must be in before a stage opens: a shift never starts its clock without a picture.
export async function loadView(stage: StageId): Promise<void> {
  if (wantsSolid(stage)) {
    try {
      await within(LATE_MS, loadVillage());
      return;
    } catch {
      // This stage is 2D. A model that is only late goes on, for the next one.
    }
  }
  await loadFlat();
}

// The view of a new shift. One in 2D has no use for the village, which takes 45 MB. The next 3D stage
// loads it again, from the files that the phone keeps.
export function viewFor(stage: StageId): ShiftView {
  const wanted = wantsSolid(stage);
  shown = present((wanted ? solid : undefined) ?? flat, "a view of the shift");
  if (!wanted && solid) {
    solid.solid?.free();
    solid = undefined;
    coming = undefined;
  }
  return shown;
}

// A result looks like the shift before it. Without one, on a dev page, like a new one.
export const endOf = (stage: StageId): Solid | undefined =>
  (shown ?? (wantsSolid(stage) ? solid : undefined))?.solid;

// The village for the title, if it is in.
export const titleSolid = () => (wantsSolid("1-1") ? solid?.solid : undefined);

// Fetches it for the title, and so for the first stage. The title keeps its picture without it.
export async function loadTitleSolid(): Promise<Solid | undefined> {
  if (wantsSolid("1-1")) {
    await loadVillage().catch(() => {});
  }
  return titleSolid();
}

// Later shifts are 2D, once the 2D view is in. If it does not download, 3D stays.
export async function dropSolid(): Promise<void> {
  await loadFlat();
  dropped = true;
}
