import type { Shift } from "./shift";
import { isStageId, STAGES, type StageId } from "./stages";

export type Stars = 0 | 1 | 2 | 3;

export type Outcome = {
  readonly served: number;
  readonly wrongFirstTries: number;
  // 0 is a failed shift.
  readonly stars: Stars;
  readonly gold: boolean;
};

// The best result of one passed stage.
export type Best = { readonly stars: Exclude<Stars, 0>; readonly gold: boolean };

// The `progress` of the browser save. A stage that was never passed has no entry.
export type Progress = Readonly<Partial<Record<StageId, Best>>>;

export type Gate = "locked" | "bossNotPassed" | "open";

// In the order they open.
export const WORLD_1 = ["1-1", "1-2", "1-3", "1-4"] as const satisfies readonly StageId[];

const BOSS: StageId = "1-4";

const GATE_STARS = 6;

export function outcome({ stage, served, wrongFirstTries }: Shift): Outcome {
  const { minimum, target } = STAGES[stage];
  const stars = served < minimum ? 0 : served < target ? 1 : wrongFirstTries > 1 ? 2 : 3;
  // A wrong total is always a wrong first try, so 0 of them means no wrong try at all.
  return { served, wrongFirstTries, stars, gold: stars === 3 && wrongFirstTries === 0 };
}

export function openStages(progress: Progress): ReadonlyArray<StageId> {
  // The whole chain must be passed: stars saved from co-op further on must not let a child skip.
  const next = WORLD_1.findIndex((id) => !progress[id]);
  return next === -1 ? WORLD_1 : WORLD_1.slice(0, next + 1);
}

// For the savings jar and the gate. Stars saved from co-op count once the child reaches the stage.
export const worldStars = (progress: Progress): number =>
  openStages(progress).reduce((sum, id) => sum + (progress[id]?.stars ?? 0), 0);

export function gate(progress: Progress): Gate {
  if (worldStars(progress) < GATE_STARS) return "locked";
  return openStages(progress).includes(BOSS) && progress[BOSS] ? "open" : "bossNotPassed";
}

export function merge(a: Progress, b: Progress): Progress {
  const merged: Partial<Record<StageId, Best>> = { ...a };
  for (const id of Object.keys(b).filter(isStageId)) {
    const theirs = b[id];
    if (!theirs) continue;
    const ours = merged[id] ?? theirs;
    merged[id] = {
      stars: ours.stars > theirs.stars ? ours.stars : theirs.stars,
      gold: ours.gold || theirs.gold,
    };
  }
  return merged;
}
