// What the map and the stage card show, worked out from the saved progress.
import { openStages } from "@laris/game/progress";
import type { Best, Progress, Stars, World } from "@laris/game/progress";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";

export type StageState = "played" | "next" | "locked";

export type MapSpot = {
  readonly stage: StageId;
  readonly state: StageState;
  readonly stars: Stars;
  readonly gold: boolean;
};

export function stagesOf(progress: Progress, world: World<StageId>) {
  const everyOpen = openStages(progress);
  const open = world.stages.filter((stage) => everyOpen.includes(stage));
  const stages = world.stages.map((stage): MapSpot => {
    if (!open.includes(stage)) {
      return { stage, state: "locked", stars: 0, gold: false };
    }
    const best = progress[stage];
    return best
      ? { stage, state: "played", stars: best.stars, gold: best.gold }
      : { stage, state: "next", stars: 0, gold: false };
  });
  // Where the child stands: the next stage, or the last one when every stage has stars.
  return { stages, current: open.length - 1 };
}

// The lines of the stage card. `best` is the player's best result of the stage.
export function starNeeds(stage: StageId, best: Best | undefined) {
  const { minimum, target } = STAGES[stage];
  const stars = best?.stars ?? 0;
  return [
    { award: 1, customers: minimum, done: stars >= 1 },
    { award: 2, customers: target, done: stars >= 2 },
    { award: 3, customers: target, done: stars >= 3 },
    { award: "gold", customers: target, done: best?.gold ?? false },
  ] as const;
}
