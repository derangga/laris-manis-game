import type { StageId } from "@laris/game/stages";
import type { SaveData } from "../save/check";

// A scene plays by itself once, before the stage it comes before. A child with a star there knows it
// already. A scene before a map comes before the world's first stage.
export const due = (name: string, stage: StageId, { seen, progress }: SaveData) =>
  !seen?.includes(name) && !progress[stage];
