import type * as Cloudflare from "@alchemy.run/cloudflare";
import { RateLimitedError } from "@laris/protocol/errors";
import { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

export class RateLimiter extends Context.Service<
  RateLimiter,
  { readonly check: (key: string) => Effect.Effect<void, RateLimitedError> }
>()("RateLimiter") {}

export const layerRateLimiter = (binding: Cloudflare.Workers.RateLimitClient) =>
  Layer.succeed(RateLimiter, {
    check: Effect.fn("RateLimiter.check")(
      function* (key: string) {
        const { success } = yield* binding.limit({ key });
        if (!success) {
          return yield* new RateLimitedError();
        }
      },
      // A broken limiter must not keep players out.
      Effect.catchTag("RateLimitError", () => Effect.logError("RateLimitError")),
      Effect.provide(RuntimeContext.phantom),
    ),
  });
