import { expect, test } from "bun:test";
import { RateLimitError } from "@alchemy.run/cloudflare/Workers/RateLimit";
import { RateLimitedError } from "@laris/protocol/errors";
import * as Effect from "effect/Effect";
import { layerRateLimiter, RateLimiter } from "./rate-limiter";

type Binding = Parameters<typeof layerRateLimiter>[0];

const check = (limit: Binding["limit"]) =>
  Effect.gen(function* () {
    const limiter = yield* RateLimiter;
    return yield* limiter.check("key");
  }).pipe(Effect.provide(layerRateLimiter({ raw: Effect.never, limit })), Effect.flip, Effect.flip);

test("refuses when the binding says no, and lets through when the binding is broken", async () => {
  await Effect.runPromise(check(() => Effect.succeed({ success: true })));
  const refused = check(() => Effect.succeed({ success: false }));
  expect(await Effect.runPromise(Effect.flip(refused))).toBeInstanceOf(RateLimitedError);
  const broken = Effect.fail(new RateLimitError({ message: "down", cause: null }));
  await Effect.runPromise(check(() => broken));
});
