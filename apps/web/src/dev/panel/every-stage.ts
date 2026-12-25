import type { Progress, World } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { stagesOf } from "../../map/stages";

// The map with every stage open. Stars stay the saved ones, and the child stays where they are.
export function everyStageOpen(progress: Progress, world: World<StageId>) {
  const { stages, current } = stagesOf(progress, world);
  return {
    current,
    stages: stages.map((spot) => {
      if (spot.state !== "locked") {
        return spot;
      }
      const best = progress[spot.stage];
      return { ...spot, ...best, state: best ? ("played" as const) : ("next" as const) };
    }),
  };
}
