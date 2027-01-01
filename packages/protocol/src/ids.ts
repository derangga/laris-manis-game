import { isStageId } from "@laris/game/stages";
import * as Schema from "effect/Schema";

export const ProfileId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("ProfileId"));
export type ProfileId = typeof ProfileId.Type;

export const StageId = Schema.String.pipe(Schema.refine(isStageId));
