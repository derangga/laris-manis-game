import type * as Cloudflare from "@alchemy.run/cloudflare";
import { RateLimitedError } from "@laris/protocol/errors";
import { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

type Limiter = { readonly check: (key: string) => Effect.Effect<void, RateLimitedError> };

// The checks for a deleted profile, and the tries to sign in, count apart.
export class RateLimiter extends Context.Service<RateLimiter, Limiter>()("RateLimiter") {}
export class SignInLimiter extends Context.Service<SignInLimiter, Limiter>()("SignInLimiter") {}

const limiter = (binding: Cloudflare.Workers.RateLimitClient): Limiter => ({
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

export const layerRateLimiter = (binding: Cloudflare.Workers.RateLimitClient) =>
  Layer.succeed(RateLimiter, limiter(binding));

export const layerSignInLimiter = (binding: Cloudflare.Workers.RateLimitClient) =>
  Layer.succeed(SignInLimiter, limiter(binding));
