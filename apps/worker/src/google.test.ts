import { expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as TestClock from "effect/testing/TestClock";
import { config, HOME } from "../test/app";
import { googleStandIn } from "../test/google-stand-in";
import { GoogleAuth, GoogleFailed, layerGoogleAuth } from "./google";

test("gives Google 10 seconds, and does not ask again after them", async () => {
  const standIn = googleStandIn();
  standIn.never();
  const failure = await Effect.runPromise(
    Effect.gen(function* () {
      const google = yield* GoogleAuth;
      const asking = yield* google
        .identity({ code: "c", verifier: "v", nonce: "n", redirectUri: HOME })
        .pipe(Effect.flip, Effect.forkChild);
      // Until the request is at the stand-in.
      yield* Effect.promise(async () => {
        while (standIn.forms.length === 0) {
          await Bun.sleep(5);
        }
      });
      yield* TestClock.adjust("10 seconds");
      return yield* Fiber.join(asking);
    }).pipe(
      Effect.provide(layerGoogleAuth(config().google).pipe(Layer.provide(standIn.http))),
      Effect.provide(TestClock.layer()),
    ),
  );
  await Effect.runPromise(standIn.stop());
  expect(failure).toEqual(new GoogleFailed({ reason: "Unreachable" }));
  expect(standIn.forms).toHaveLength(1);
});
