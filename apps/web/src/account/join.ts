// What a pass does with a save and an account: the table of system design section 5, "Join device
// progress with account progress". Nothing here sends or writes.
import { raises } from "@laris/game/progress";
import type { Progress } from "@laris/game/progress";
import { isStageId } from "@laris/game/stages";
import type { SaveData } from "../save/check";
import type { Cloud } from "../save/save";
import type { Sent } from "./client";

// "send": the account lacks something. "take": the save gets what the account has, and joins it.
// "ask": the parent decides.
export type Join = "nothing" | "send" | "take" | "ask";

const any = (progress: Progress) => Object.keys(progress).length > 0;

// What the account does not have of this save. Only a stage of this build can be sent.
export function toSend(save: SaveData, cloud: Cloud): Sent {
  const results = Object.entries(raises(save.progress, cloud.progress)).flatMap(([stageId, best]) =>
    best && isStageId(stageId) ? [{ stageId, ...best }] : [],
  );
  // A guest's choice was never sent. After the join, only a choice that waits is.
  const waits = save.profileId === null ? save.player !== cloud.player : save.playerToSend;
  return { results, ...(waits && save.player && { player: save.player }) };
}

export function joinOf(save: SaveData, cloud: Cloud): Join {
  // From another account: never added without asking.
  if (save.profileId !== null && save.profileId !== cloud.profileId) {
    return "ask";
  }
  // A guest's better stars join an account with stars only by the parent's word.
  if (
    save.profileId === null &&
    any(cloud.progress) &&
    any(raises(save.progress, cloud.progress))
  ) {
    return "ask";
  }
  const { results, player } = toSend(save, cloud);
  if (results.length > 0 || player) {
    return "send";
  }
  const has =
    save.profileId !== null &&
    !any(raises(cloud.progress, save.progress)) &&
    (cloud.player ?? save.player) === save.player;
  return has ? "nothing" : "take";
}
