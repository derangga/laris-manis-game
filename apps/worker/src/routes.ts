import { CurrentParent, LarisApi } from "@laris/protocol/api";
import { DevApi } from "@laris/protocol/dev";
import { SignedOutError } from "@laris/protocol/errors";
import type * as Config from "effect/Config";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as HttpEffect from "effect/http/HttpEffect";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import { Account } from "./account";
import { authRoutes, devRoutes, layerGoogleRoutes } from "./auth-routes";
import type { appConfig } from "./config";
import { Consent } from "./consent";
import { cookiesFor } from "./cookies";
import type { Cookies } from "./cookies";
import { Profiles } from "./profiles";
import { RateLimiter } from "./rate-limiter";
import { layerSignedIn, sessionToken, Sessions } from "./sessions";
import { SignIn } from "./sign-in";

// Around the whole router, so that a route that is added later is covered too.
const sameOrigin = (appOrigins: ReadonlyArray<string>) =>
  HttpRouter.middleware(
    (route) =>
      Effect.gen(function* () {
        const request = yield* HttpServerRequest.HttpServerRequest;
        if (request.method !== "GET" && request.method !== "HEAD") {
          // A preview does not know its address before the deploy, so then only its own is allowed.
          const allowed =
            appOrigins.length > 0 ? appOrigins : [new URL(request.originalUrl).origin];
          // "null" is what a sandboxed page sends, so no list may allow it.
          const { origin = "null" } = request.headers;
          if (origin === "null" || !allowed.includes(origin)) {
            yield* Effect.logWarning("WrongOrigin");
            return HttpServerResponse.empty({ status: 403 });
          }
        }
        return yield* route;
      }),
    { global: true },
  );

const profilesRoutes = HttpApiBuilder.group(
  LarisApi,
  "profiles",
  Effect.fn(function* (handlers) {
    const profiles = yield* Profiles;
    const limiter = yield* RateLimiter;
    return handlers
      .handle(
        "gone",
        Effect.fn("profiles.gone")(function* ({ payload, request }) {
          // The address only counts the tries. It is never logged or stored.
          yield* limiter.check(`gone:${request.headers["cf-connecting-ip"] ?? ""}`);
          return { gone: yield* profiles.isGone(payload.profileId) };
        }),
      )
      .handle(
        "save",
        Effect.fn("profiles.save")(function* ({ params, payload }) {
          return yield* profiles.save(yield* CurrentParent, params.id, payload);
        }),
      );
  }),
);

// Appended after the one that sends a moved session's cookie again, so this one wins.
const dropCookie = (cookies: Cookies) =>
  HttpEffect.appendPreResponseHandler((_request, response) =>
    Effect.succeed(cookies.session.expire(response)),
  );

const accountRoutes = (cookies: Cookies) =>
  HttpApiBuilder.group(
    LarisApi,
    "account",
    Effect.fn(function* (handlers) {
      const account = yield* Account;
      const consent = yield* Consent;
      return handlers
        .handle(
          "me",
          Effect.fn("account.me")(function* () {
            const parent = yield* CurrentParent;
            return yield* account.load(parent.parentId);
          }),
        )
        .handle(
          "accept",
          Effect.fn("account.accept")(function* ({ payload }) {
            const parent = yield* CurrentParent;
            return yield* consent.accept(parent.parentId, payload.version);
          }),
        )
        .handle(
          "decline",
          Effect.fn("account.decline")(function* () {
            const parent = yield* CurrentParent;
            yield* consent.decline(parent.parentId, yield* sessionToken(cookies));
            yield* dropCookie(cookies);
          }),
        )
        .handle(
          "delete",
          Effect.fn("account.delete")(function* ({ query }) {
            const parent = yield* CurrentParent;
            const token = yield* sessionToken(cookies);
            // SignedIn has answered this already.
            if (Option.isNone(token)) {
              return yield* new SignedOutError();
            }
            yield* account.remove(parent.parentId, token.value, query.profileId);
            yield* dropCookie(cookies);
          }),
        );
    }),
  );

const crypto = Layer.mergeAll(Digest.layerWebCrypto, Mac.layerWebCrypto).pipe(
  Layer.provideMerge(SecureRandom.layerWebCrypto),
);

// Needs `Db`, `GoogleAuth` and both limiters.
export const layerRoutes = (config: Config.Success<ReturnType<typeof appConfig>>) => {
  const cookies = cookiesFor(config.secureCookies);
  const api = HttpApiBuilder.layer(LarisApi).pipe(
    Layer.provide([accountRoutes(cookies), authRoutes(cookies), profilesRoutes]),
    Layer.provide(layerSignedIn(cookies)),
  );
  const dev = config.devSignIn
    ? HttpApiBuilder.layer(DevApi).pipe(Layer.provide(devRoutes(cookies)))
    : Layer.empty;
  return Layer.mergeAll(
    api,
    dev,
    layerGoogleRoutes({ appOrigins: config.appOrigins, google: config.google, cookies }),
    sameOrigin(config.appOrigins),
  ).pipe(
    Layer.provide([Consent.layer, Profiles.layer, SignIn.layer]),
    Layer.provide(Account.layer),
    Layer.provide(Sessions.layer),
    // The builder asks for the platform's services for files and ETags, which no endpoint uses.
    Layer.provide([crypto, HttpServer.layerServices]),
  );
};
