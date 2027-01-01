import { isStageId } from "@laris/game/stages";
import * as Schema from "effect/Schema";

export const ParentId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("ParentId"));
export type ParentId = typeof ParentId.Type;

export const ProfileId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("ProfileId"));
export type ProfileId = typeof ProfileId.Type;

export const StageId = Schema.String.pipe(Schema.refine(isStageId));
