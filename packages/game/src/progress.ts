import type { Shift } from "./shift";
import { STAGES } from "./stages";
import type { Stage, StageId } from "./stages";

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

// Any stage a save can name: a newer version may have saved one that STAGES does not have yet.
export type SavedStageId = `${number}-${number}`;

export const isSavedStageId = (value: string): value is SavedStageId => /^\d+-\d+$/.test(value);

// The `progress` of the browser save. A stage that was never passed has no entry.
export type Progress = Readonly<Partial<Record<SavedStageId, Best>>>;

export type Gate = "locked" | "bossNotPassed" | "open";

// The stages in the order they open. The last one is the boss.
export type World<Id extends SavedStageId = SavedStageId> = {
  readonly stages: readonly [Id, Id, Id, Id];
};

export const WORLD_1 = {
  stages: ["1-1", "1-2", "1-3", "1-4"],
} as const satisfies World<StageId>;

export const WORLD_2 = {
  stages: ["2-1", "2-2", "2-3", "2-4"],
} as const satisfies World<StageId>;

export const WORLD_3 = {
  stages: ["3-1", "3-2", "3-3", "3-4"],
} as const satisfies World<StageId>;

export const WORLD_4 = {
  stages: ["4-1", "4-2", "4-3", "4-4"],
} as const satisfies World<StageId>;

export const WORLD_5 = {
  stages: ["5-1", "5-2", "5-3", "5-4"],
} as const satisfies World<StageId>;

export const WORLD_6 = {
  stages: ["6-1", "6-2", "6-3", "6-4"],
} as const satisfies World<StageId>;

// The built worlds, in the order they open. A world that is not listed cannot open.
export const WORLDS: ReadonlyArray<World<StageId>> = [
  WORLD_1,
  WORLD_2,
  WORLD_3,
  WORLD_4,
  WORLD_5,
  WORLD_6,
];

const GATE_STARS = 6;

function starsFor({ minimum, target }: Stage, served: number, wrongFirstTries: number): Stars {
  if (served < minimum) {
    return 0;
  }
  if (served < target) {
    return 1;
  }
  return wrongFirstTries > 1 ? 2 : 3;
}

export function outcome({ stage, served, wrongFirstTries }: Shift): Outcome {
  const stars = starsFor(STAGES[stage], served, wrongFirstTries);
  // Any wrong total or change has a wrong first try, so 0 of them means no wrong try at all.
  return { served, wrongFirstTries, stars, gold: stars === 3 && wrongFirstTries === 0 };
}

// The stars of these stages, or of every stage passed.
export const starsOf = (
  progress: Progress,
  stages: ReadonlyArray<SavedStageId> = Object.keys(progress).filter(isSavedStageId),
): number => stages.reduce((sum, id) => sum + (progress[id]?.stars ?? 0), 0);

export function openStages(
  progress: Progress,
  worlds: ReadonlyArray<World> = WORLDS,
): ReadonlyArray<SavedStageId> {
  const open: Array<SavedStageId> = [];
  for (const { stages } of worlds) {
    // The whole chain must be passed: stars saved from co-op further on must not let a child skip.
    const next = stages.findIndex((id) => !progress[id]);
    open.push(...(next === -1 ? stages : stages.slice(0, next + 1)));
    // The next world stays closed until this one's gate is open.
    if (next !== -1 || starsOf(progress, stages) < GATE_STARS) {
      break;
    }
  }
  return open;
}

// The last world with an open stage, whose map Main leads to.
export function newestWorld(progress: Progress): World<StageId> {
  const open = openStages(progress);
  return WORLDS.findLast(({ stages }) => open.includes(stages[0])) ?? WORLD_1;
}

// For the savings jar and the gate. Stars saved from co-op count once the child reaches the stage.
export function worldStars(
  progress: Progress,
  world: World,
  worlds: ReadonlyArray<World> = WORLDS,
): number {
  const open = openStages(progress, worlds);
  return starsOf(
    progress,
    world.stages.filter((id) => open.includes(id)),
  );
}

export function gate(
  progress: Progress,
  world: World,
  worlds: ReadonlyArray<World> = WORLDS,
): Gate {
  // World 6 is the last world, and its gate needs no stars (system design: Open stages).
  if (world !== WORLD_6 && worldStars(progress, world, worlds) < GATE_STARS) {
    return "locked";
  }
  const boss = world.stages[3];
  return openStages(progress, worlds).includes(boss) && progress[boss] ? "open" : "bossNotPassed";
}

export function worldOf(stage: SavedStageId, worlds: ReadonlyArray<World> = WORLDS): World {
  const world = worlds.find(({ stages }) => stages.includes(stage));
  if (!world) {
    throw new Error(`No world has stage ${stage}`);
  }
  return world;
}

// The badge of a world. A shift earns it when this turns true, so it is never stored.
export const hasBadge = (progress: Progress, world: World): boolean =>
  world.stages.every((id) => progress[id]?.stars === 3);

// Whether this shift is the one that earns the badge.
export function earnsBadge(
  before: Progress,
  stage: SavedStageId,
  { stars, gold }: Outcome,
  worlds: ReadonlyArray<World> = WORLDS,
): boolean {
  if (stars !== 3) {
    return false;
  }
  const world = worldOf(stage, worlds);
  return !hasBadge(before, world) && hasBadge(merge(before, { [stage]: { stars, gold } }), world);
}

export function merge(a: Progress, b: Progress): Progress {
  const merged: Partial<Record<SavedStageId, Best>> = { ...a };
  for (const id of Object.keys(b).filter(isSavedStageId)) {
    const theirs = b[id];
    if (!theirs) {
      continue;
    }
    const ours = merged[id] ?? theirs;
    merged[id] = {
      stars: ours.stars > theirs.stars ? ours.stars : theirs.stars,
      gold: ours.gold || theirs.gold,
    };
  }
  return merged;
}

// The results of `a` that would raise one of `b` in a merge().
export function raises(a: Progress, b: Progress): Progress {
  const better: Partial<Record<SavedStageId, Best>> = {};
  for (const id of Object.keys(a).filter(isSavedStageId)) {
    const ours = a[id];
    const theirs = b[id];
    if (ours && (!theirs || ours.stars > theirs.stars || (ours.gold && !theirs.gold))) {
      better[id] = ours;
    }
  }
  return better;
}
