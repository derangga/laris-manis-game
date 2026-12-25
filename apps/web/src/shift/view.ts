// The one seam between the shift screen and what draws its scene: flat.ts in 2D, or in 3D
// ../shift3d/solid.ts for `?look=3d` and ../village/village.ts for `?look=village`.
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { present } from "../present";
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
  readonly solid?: true;
};

// A model that takes longer than this gives a 2D shift.
const LATE_MS = 4000;

// Read once, from the address of the page.
const look = new URLSearchParams(location.search).get("look");
let flat: ShiftView | undefined;
let solid: ShiftView | undefined;
// 3D is slow or cannot draw here, for the rest of this visit.
let dropped = false;

const wantsSolid = (stage: StageId) =>
  !dropped &&
  (look === "village"
    ? stage === "1-2" || stage === "1-4"
    : look === "3d" && stage.startsWith("1-"));

const loadFlat = async () => {
  flat ??= (await import("./flat")).flat;
};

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
      solid ??= await within(
        LATE_MS,
        (look === "3d" ? import("../shift3d/solid") : import("../village/village")).then((module) =>
          module.loadSolid(),
        ),
      );
      return;
    } catch {
      // 2D, and the next stage that opens tries again.
    }
  }
  await loadFlat();
}

// The view of a new shift.
export const viewFor = (stage: StageId): ShiftView =>
  present((wantsSolid(stage) ? solid : undefined) ?? flat, "a view of the shift");

// Later shifts are 2D, once the 2D view is in. If it does not download, 3D stays.
export async function dropSolid(): Promise<void> {
  await loadFlat();
  dropped = true;
}
