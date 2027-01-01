// The API of the account, derived from the contract. Effect stays in here: what comes out is a
// promise that never rejects for a failure of the network or the server.
import { LarisApi } from "@laris/protocol/api";
import type { Me } from "@laris/protocol/api";
import type { ServiceUnavailableError } from "@laris/protocol/errors";
import * as Context from "effect/Context";
import type * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import type * as HttpClientError from "effect/http/HttpClientError";
import * as HttpApiClient from "effect/http-api/HttpApiClient";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import type * as Schema from "effect/Schema";

export type Account = typeof Me.Type;
export type Trouble = "offline" | "unavailable";

export type MeAnswer =
  | { readonly show: "signedIn"; readonly account: Account }
  | { readonly show: "signedOut" }
  | { readonly show: Trouble };

export type AccountApi = {
  readonly me: () => Promise<MeAnswer>;
  // What stopped it, if anything did.
  readonly signOut: () => Promise<Trouble | undefined>;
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
    signOut: () =>
      run(signOut.pipe(Effect.as(undefined)), (trouble): Trouble | undefined => trouble),
  };
}
