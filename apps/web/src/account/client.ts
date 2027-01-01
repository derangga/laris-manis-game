// The API of the account, derived from the contract. Effect stays in here: what comes out is a
// promise that never rejects for a failure of the network or the server.
import { CONSENT_VERSION, LarisApi } from "@laris/protocol/api";
import type { Cloud, Me, Player, Profile, Results } from "@laris/protocol/api";
import type { ServiceUnavailableError } from "@laris/protocol/errors";
import { ProfileId } from "@laris/protocol/ids";
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpApiClient from "effect/http-api/HttpApiClient";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";

export type Account = typeof Me.Type;
export type Trouble = "offline" | "unavailable";

export type MeAnswer =
  | { readonly show: "signedIn"; readonly account: Account }
  | { readonly show: "signedOut" }
  | { readonly show: Trouble };

export type AgreeAnswer =
  | { readonly show: "agreed"; readonly profile: typeof Profile.Type }
  // "newer": the server asks for a newer text than this build has.
  | { readonly show: "signedOut" | "newer" | Trouble };

// What is sent of a save. `player` only when a child chose on this device.
export type Sent = {
  readonly results: typeof Results.Type;
  readonly player?: typeof Player.Type;
};

export type SaveAnswer =
  | { readonly show: "saved"; readonly cloud: typeof Cloud.Type }
  | { readonly show: "signedOut" | "noConsent" | "notYours" | Trouble };

// "tooOld": the sign-in is too long ago for a deletion. "notYours": the session is another parent's.
export type Removed = "deleted" | "signedOut" | "tooOld" | "notYours" | Trouble;

export type AccountApi = {
  readonly save: (id: ProfileId, sent: Sent) => Promise<SaveAnswer>;
  readonly me: () => Promise<MeAnswer>;
  readonly agree: () => Promise<AgreeAnswer>;
  // "Tidak setuju". What stopped it, if anything did: without a session it is done.
  readonly decline: () => Promise<Trouble | undefined>;
  // What stopped it, if anything did.
  readonly signOut: () => Promise<Trouble | undefined>;
  // "Hapus akun", of the account with this profile.
  readonly remove: (profileId: string) => Promise<Removed>;
  // Whether this profile is deleted, as the server says it. Undefined when it did not say.
  readonly gone: (profileId: string) => Promise<boolean | undefined>;
};

export class LarisClient extends Context.Service<LarisClient>()("LarisClient", {
  make: (baseUrl: string) => HttpApiClient.make(LarisApi, { baseUrl }),
}) {}

// For the whole call, the answer's body included.
const LIMIT: Duration.Input = "10 seconds";

// Only a request that did not get through is a lost connection. Any other answer is the server's.
const troubleOf = ({ reason }: HttpClientError.HttpClientError): Trouble =>
  Predicate.isTagged(reason, "TransportError") ? "offline" : "unavailable";

const me = Effect.gen(function* () {
  const client = yield* LarisClient;
  return yield* client.account.me();
});

const signOut = Effect.gen(function* () {
  const client = yield* LarisClient;
  yield* client.auth.signOut();
});

// The version of the text in this build, never the one that the server names.
const agree = Effect.gen(function* () {
  const client = yield* LarisClient;
  return yield* client.account.accept({ payload: { version: CONSENT_VERSION } });
});

const decline = Effect.gen(function* () {
  const client = yield* LarisClient;
  yield* client.account.decline();
});

// A save and an intent hold their ID as a plain string.
const decodeProfileId = Schema.decodeUnknownEffect(ProfileId);

const remove = (id: string) =>
  Effect.gen(function* () {
    const client = yield* LarisClient;
    const profileId = yield* decodeProfileId(id);
    yield* client.account.delete({ query: { profileId } });
  });

const gone = (id: string) =>
  Effect.gen(function* () {
    const client = yield* LarisClient;
    const profileId = yield* decodeProfileId(id);
    return (yield* client.profiles.gone({ payload: { profileId } })).gone;
  });

const saveProgress = (id: ProfileId, payload: Sent) =>
  Effect.gen(function* () {
    const client = yield* LarisClient;
    return yield* client.profiles.save({ params: { id }, payload });
  });

// What every call handles the same way, and so all that a call may leave open.
type ApiCall<A> = Effect.Effect<
  A,
  HttpClientError.HttpClientError | Schema.SchemaError | ServiceUnavailableError,
  LarisClient
>;

export function createApi(baseUrl: string, limit: Duration.Input = LIMIT): AccountApi {
  const layer = Layer.effect(LarisClient, LarisClient.make(baseUrl)).pipe(
    Layer.provide(FetchHttpClient.layer),
  );
  // A call that forgot an error of its endpoint is no `ApiCall`, and stops the build.
  const run = <A, B>(call: ApiCall<A>, troubled: (trouble: Trouble) => B) => {
    // Nothing is left over, which `runPromise` would not check.
    const handled: Effect.Effect<A | B> = call.pipe(
      Effect.timeout(limit),
      Effect.catchTags({
        ServiceUnavailableError: () => Effect.succeed(troubled("unavailable")),
        // An answer that this version cannot read.
        SchemaError: () => Effect.succeed(troubled("unavailable")),
        HttpClientError: (error) => Effect.succeed(troubled(troubleOf(error))),
        TimeoutError: () => Effect.succeed(troubled("offline")),
      }),
      Effect.provide(layer),
    );
    return Effect.runPromise(handled);
  };
  return {
    save: (id, sent) =>
      run(
        saveProgress(id, sent).pipe(
          Effect.map((cloud): SaveAnswer => ({ show: "saved", cloud })),
          Effect.catchTags({
            SignedOutError: () => Effect.succeed<SaveAnswer>({ show: "signedOut" }),
            NoConsentError: () => Effect.succeed<SaveAnswer>({ show: "noConsent" }),
            NotYourProfileError: () => Effect.succeed<SaveAnswer>({ show: "notYours" }),
          }),
        ),
        (show): SaveAnswer => ({ show }),
      ),
    me: () =>
      run(
        me.pipe(
          Effect.map((account): MeAnswer => ({ show: "signedIn", account })),
          Effect.catchTags({
            SignedOutError: () => Effect.succeed<MeAnswer>({ show: "signedOut" }),
          }),
        ),
        (show): MeAnswer => ({ show }),
      ),
    agree: () =>
      run(
        agree.pipe(
          Effect.map((profile): AgreeAnswer => ({ show: "agreed", profile })),
          Effect.catchTags({
            SignedOutError: () => Effect.succeed<AgreeAnswer>({ show: "signedOut" }),
            ConsentVersionError: () => Effect.succeed<AgreeAnswer>({ show: "newer" }),
          }),
        ),
        (show): AgreeAnswer => ({ show }),
      ),
    decline: () =>
      run(
        decline.pipe(
          Effect.as(undefined),
          Effect.catchTags({ SignedOutError: () => Effect.succeed(undefined) }),
        ),
        (trouble): Trouble | undefined => trouble,
      ),
    signOut: () =>
      run(signOut.pipe(Effect.as(undefined)), (trouble): Trouble | undefined => trouble),
    remove: (id) =>
      run(
        remove(id).pipe(
          Effect.as<Removed>("deleted"),
          Effect.catchTags({
            SignedOutError: () => Effect.succeed<Removed>("signedOut"),
            SignInTooOldError: () => Effect.succeed<Removed>("tooOld"),
            NotYourProfileError: () => Effect.succeed<Removed>("notYours"),
          }),
        ),
        (trouble): Removed => trouble,
      ),
    gone: (id) =>
      run(
        gone(id).pipe(Effect.catchTags({ RateLimitedError: () => Effect.succeed(undefined) })),
        () => undefined,
      ),
  };
}
