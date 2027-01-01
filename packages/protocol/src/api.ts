import { STAGES } from "@laris/game/stages";
import * as Schema from "effect/Schema";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import {
  ConsentVersionError,
  NoConsentError,
  NotYourProfileError,
  RateLimitedError,
  ServiceUnavailableError,
  SignedOutError,
  SignInTooOldError,
} from "./errors";
import { ProfileId, StageId } from "./ids";

// Browser redirects and sign-out are plain routes of the Worker. Only their paths are shared.
export const GOOGLE_START_PATH = "/auth/google/start";
export const GOOGLE_CALLBACK_PATH = "/auth/google/callback";
export const SIGN_OUT_PATH = "/auth/signout";

export const Player = Schema.Literals(["bimo", "tala"]);

// A list, because a record drops a stage that does not exist, and the Worker has to refuse it.
export const Results = Schema.Array(
  Schema.Struct({
    stageId: StageId,
    stars: Schema.Literals([1, 2, 3]),
    gold: Schema.Boolean,
  }).check(Schema.makeFilter((result) => !result.gold || result.stars === 3)),
).check(Schema.isMaxLength(Object.keys(STAGES).length));

export const Cloud = Schema.Struct({ player: Schema.NullOr(Player), results: Results });

export const Profile = Schema.Struct({ id: ProfileId, ...Cloud.fields });

export const Me = Schema.Struct({
  email: Schema.String,
  consentNeeded: Schema.Boolean,
  profile: Schema.NullOr(Profile),
});

export const GetMe = HttpApiEndpoint.get("me", "/api/me", {
  success: Me,
  error: [SignedOutError, ServiceUnavailableError],
});

export const AcceptConsent = HttpApiEndpoint.post("accept", "/api/consent", {
  payload: Schema.Struct({ version: Schema.Int }),
  success: Profile,
  error: [SignedOutError, ConsentVersionError, ServiceUnavailableError],
});

export const DeclineConsent = HttpApiEndpoint.delete("decline", "/api/consent", {
  success: HttpApiSchema.NoContent,
  error: [SignedOutError, ServiceUnavailableError],
});

export const DeleteMe = HttpApiEndpoint.delete("delete", "/api/me", {
  success: HttpApiSchema.NoContent,
  error: [SignedOutError, SignInTooOldError, ServiceUnavailableError],
});

export const SaveProgress = HttpApiEndpoint.put("save", "/api/profiles/:id/progress", {
  params: Schema.Struct({ id: ProfileId }),
  // `player` is left out when the child did not choose on this device.
  payload: Schema.Struct({ results: Results, player: Schema.optionalKey(Player) }),
  success: Cloud,
  error: [SignedOutError, NoConsentError, NotYourProfileError, ServiceUnavailableError],
});

export const ProfileGone = HttpApiEndpoint.post("gone", "/api/profiles/gone", {
  payload: Schema.Struct({ profileId: ProfileId }),
  success: Schema.Struct({ gone: Schema.Boolean }),
  error: [RateLimitedError, ServiceUnavailableError],
});

// Only endpoints with a handler. GetMe, AcceptConsent, DeclineConsent, DeleteMe and SaveProgress wait for SignedIn.
export const Profiles = HttpApiGroup.make("profiles").add(ProfileGone);

export const LarisApi = HttpApi.make("LarisApi").add(Profiles);
