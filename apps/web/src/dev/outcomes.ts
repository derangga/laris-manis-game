// Made-up results, for /dev/shift and the dev panel.
import type { Outcome } from "@laris/game/progress";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";

// A shift of this stage that ends in the asked result.
export function outcomeFor(stage: StageId, result: string): Outcome {
  const { minimum, target } = STAGES[stage];
  if (result === "0") {
    return { served: minimum - 1, wrongFirstTries: 1, stars: 0, gold: false };
  }
  if (result === "1") {
    return { served: minimum, wrongFirstTries: 1, stars: 1, gold: false };
  }
  if (result === "2") {
    return { served: target, wrongFirstTries: 2, stars: 2, gold: false };
  }
  const gold = result === "gold";
  return { served: target, wrongFirstTries: gold ? 0 : 1, stars: 3, gold };
}
