import { LarisApi } from "@laris/protocol/api";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";
import { Profiles } from "./profiles";
import { RateLimiter } from "./rate-limiter";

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
    return handlers.handle(
      "gone",
      Effect.fn("profiles.gone")(function* ({ payload, request }) {
        // The address only counts the tries. It is never logged or stored.
        yield* limiter.check(`gone:${request.headers["cf-connecting-ip"] ?? ""}`);
        return { gone: yield* profiles.isGone(payload.profileId) };
      }),
    );
  }),
);

export const layerRoutes = (appOrigins: ReadonlyArray<string>) =>
  Layer.mergeAll(
    HttpApiBuilder.layer(LarisApi).pipe(
      Layer.provide(profilesRoutes.pipe(Layer.provide(Profiles.layer))),
      // The builder asks for the platform's services for files and ETags, which no endpoint uses.
      Layer.provide(HttpServer.layerServices),
    ),
    sameOrigin(appOrigins),
  );
