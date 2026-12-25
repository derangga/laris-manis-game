import { WORLD_1 } from "@laris/game/progress";
import type { Progress } from "@laris/game/progress";
import { stagesOf } from "../../map/stages";

// The map with every stage open. Stars stay the saved ones, and the child stays where they are.
export function everyStageOpen(progress: Progress) {
  const { stages, current } = stagesOf(progress, WORLD_1);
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
