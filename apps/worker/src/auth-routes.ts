// Every route that starts or ends a session.
import { GOOGLE_CALLBACK_PATH, GOOGLE_START_PATH, LarisApi } from "@laris/protocol/api";
import type { SignInResult } from "@laris/protocol/api";
import { DevApi } from "@laris/protocol/dev";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Base64Url from "effect/encoding/Base64Url";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as HttpEffect from "effect/http/HttpEffect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import type { GoogleSettings } from "./config";
import type { Cookies } from "./cookies";
import { dbUnavailable } from "./db";
import { GoogleAuth, GoogleNotSetUp } from "./google";
import { SignInLimiter } from "./rate-limiter";
import { sessionToken, Sessions } from "./sessions";
import { SignIn } from "./sign-in";
import { BadState, openState, sealState } from "./state";

// What Google adds to our callback address. It is read, and never logged.
const Answer = Schema.Struct({
  state: Schema.String,
  code: Schema.optionalKey(Schema.String),
  error: Schema.optionalKey(Schema.String),
});

// Only ever to an address in the game.
const toGame = (result: SignInResult) => HttpServerResponse.redirect(`/?masuk=${result}`);

// A redirect, never an empty page. Only names are logged: these requests hold the code and state.
const backToGame = <E extends { readonly _tag: string }, R>(
  route: Effect.Effect<HttpServerResponse.HttpServerResponse, E, R>,
) =>
  route.pipe(
    Effect.catch((error) => Effect.logWarning(error._tag).pipe(Effect.as(toGame("coba-lagi")))),
    Effect.catchDefect(() => Effect.logError("SignInDefect").pipe(Effect.as(toGame("coba-lagi")))),
  );

export const layerGoogleRoutes = (options: {
  appOrigins: ReadonlyArray<string>;
  google: GoogleSettings;
  cookies: Cookies;
}) =>
  HttpRouter.use(
    Effect.fn(function* (router) {
      const { cookies } = options;
      const google = yield* GoogleAuth;
      const signIn = yield* SignIn;
      const limiter = yield* SignInLimiter;
      const random = yield* SecureRandom.SecureRandom;
      const digest = yield* Digest.Digest;
      const mac = yield* Mac.Mac;

      // The address only counts the tries. It is never logged or stored.
      const limit = (route: "start" | "callback") =>
        HttpServerRequest.HttpServerRequest.pipe(
          Effect.flatMap((request) =>
            limiter.check(`${route}:${request.headers["cf-connecting-ip"] ?? ""}`),
          ),
        );

      const cookieKey = Option.match(options.google, {
        onNone: () => Effect.fail(new GoogleNotSetUp()),
        onSome: (settings) => Effect.succeed(settings.cookieKey),
      });
      // A preview does not know its address before the deploy.
      const redirectUri = HttpServerRequest.HttpServerRequest.pipe(
        Effect.map(
          (request) =>
            (options.appOrigins[0] ?? new URL(request.originalUrl).origin) + GOOGLE_CALLBACK_PATH,
        ),
      );
      const token = Effect.map(random.randomBytes(32), Base64Url.encode);

      const start = Effect.gen(function* () {
        yield* limit("start");
        const state = yield* token;
        const verifier = yield* token;
        const nonce = yield* token;
        const challenge = yield* digest.digest(Digest.sha256, new TextEncoder().encode(verifier));
        const location = yield* google.authorizeUrl({
          redirectUri: yield* redirectUri,
          state,
          nonce,
          challenge: Base64Url.encode(challenge),
        });
        const sealed = yield* sealState(yield* cookieKey, { state, verifier, nonce });
        return cookies.signIn.set(sealed)(HttpServerResponse.redirect(location));
      });

      const callback = Effect.gen(function* () {
        // First, so that every answer of this route clears the cookie, whatever happens next.
        yield* HttpEffect.appendPreResponseHandler((_request, response) =>
          Effect.succeed(cookies.signIn.expire(response)),
        );
        yield* limit("callback");
        const request = yield* HttpServerRequest.HttpServerRequest;
        const saved = yield* openState(
          yield* cookieKey,
          request.cookies[cookies.signIn.name] ?? "",
        );
        const answer = yield* HttpServerRequest.schemaSearchParams(Answer);
        if (answer.state !== saved.state) {
          return yield* new BadState();
        }
        if (answer.error === "access_denied") {
          return toGame("batal");
        }
        if (answer.code === undefined) {
          return toGame("coba-lagi");
        }
        const identity = yield* google.identity({
          code: answer.code,
          verifier: saved.verifier,
          nonce: saved.nonce,
          redirectUri: yield* redirectUri,
        });
        const session = yield* signIn.finish(identity, yield* sessionToken(cookies));
        return cookies.session.set(Redacted.value(session))(toGame("ok"));
      }).pipe(
        Effect.catchTags({
          OtherParentError: () => Effect.succeed(toGame("akun-lain")),
          GoogleFailed: ({ reason }) =>
            Effect.logWarning("GoogleFailed", reason).pipe(Effect.as(toGame("coba-lagi"))),
        }),
      );

      // A route's handler may only need the request, so the signing goes in here.
      const signed = <A, E, R>(route: Effect.Effect<A, E, R>) =>
        Effect.provideService(route, Mac.Mac, mac);
      yield* router.add("GET", GOOGLE_START_PATH, backToGame(signed(start)));
      yield* router.add("GET", GOOGLE_CALLBACK_PATH, backToGame(signed(callback)));
    }),
  );

export const authRoutes = (cookies: Cookies) =>
  HttpApiBuilder.group(
    LarisApi,
    "auth",
    Effect.fn(function* (handlers) {
      const sessions = yield* Sessions;
      return handlers.handle(
        "signOut",
        Effect.fn("auth.signOut")(
          function* () {
            const token = yield* sessionToken(cookies);
            if (Option.isSome(token)) {
              yield* sessions.end(token.value).pipe(Effect.retry({ times: 2 }));
            }
            // Only once the row is gone, so a failure leaves the parent signed in.
            return cookies.session.expire(HttpServerResponse.empty({ status: 204 }));
          },
          Effect.catchTag("DbFailed", dbUnavailable),
        ),
      );
    }),
  );

// Only under `alchemy dev` with DEV_AUTH. No limit, because the browser tests share one address.
export const devRoutes = (cookies: Cookies) =>
  HttpApiBuilder.group(
    DevApi,
    "dev",
    Effect.fn(function* (handlers) {
      const signIn = yield* SignIn;
      return handlers.handle(
        "signIn",
        Effect.fn("dev.signIn")(function* ({ payload }) {
          const session = yield* signIn.finish(
            // Google's IDs are digits, so this is never one of them.
            { sub: `dev:${payload.name}`, email: `${payload.name}@dev.test` },
            yield* sessionToken(cookies),
          );
          return cookies.session.set(Redacted.value(session))(
            HttpServerResponse.empty({ status: 204 }),
          );
        }),
      );
    }),
  );
