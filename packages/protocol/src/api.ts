import { STAGES } from "@laris/game/stages";
import * as Context from "effect/Context";
import * as Schema from "effect/Schema";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiMiddleware from "effect/http-api/HttpApiMiddleware";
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
import type { ParentId } from "./ids";

// Browser redirects are plain routes of the Worker. Only their paths are shared.
export const GOOGLE_START_PATH = "/auth/google/start";
export const GOOGLE_CALLBACK_PATH = "/auth/google/callback";

// Google sign-in ends in the game at `/?masuk=<result>`.
export const SignInResult = Schema.Literals(["ok", "batal", "coba-lagi", "akun-lain"]);
export type SignInResult = typeof SignInResult.Type;

// A parent who accepted another version is asked again.
export const CONSENT_VERSION = 1;

// The parent of the session cookie.
export class CurrentParent extends Context.Service<
  CurrentParent,
  {
    readonly parentId: ParentId;
    readonly signedInAt: number;
    // Null until the parent agrees.
    readonly consentVersion: number | null;
  }
>()("CurrentParent") {}

// The Worker holds the code that reads the session.
export class SignedIn extends HttpApiMiddleware.Service<SignedIn, { provides: CurrentParent }>()(
  "SignedIn",
  { error: [SignedOutError, ServiceUnavailableError] },
) {}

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

// It names the profile that the parent was asked about, and deletes no other account.
export const DeleteMe = HttpApiEndpoint.delete("delete", "/api/me", {
  query: Schema.Struct({ profileId: ProfileId }),
  success: HttpApiSchema.NoContent,
  error: [SignedOutError, NotYourProfileError, SignInTooOldError, ServiceUnavailableError],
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

// Answers the same without a session.
export const SignOut = HttpApiEndpoint.post("signOut", "/auth/signout", {
  success: HttpApiSchema.NoContent,
  error: ServiceUnavailableError,
});

export const Account = HttpApiGroup.make("account")
  .add(GetMe, AcceptConsent, DeclineConsent, DeleteMe)
  .middleware(SignedIn);
export const Auth = HttpApiGroup.make("auth").add(SignOut);
// ProfileGone needs no session, so it comes after the middleware.
export const Profiles = HttpApiGroup.make("profiles")
  .add(SaveProgress)
  .middleware(SignedIn)
  .add(ProfileGone);

export const LarisApi = HttpApi.make("LarisApi").add(Account, Auth, Profiles);
