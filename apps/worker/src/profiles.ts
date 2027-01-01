import { ServiceUnavailableError } from "@laris/protocol/errors";
import type { ProfileId } from "@laris/protocol/ids";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Db } from "./db";

const Gone = Schema.Tuple([Schema.Struct({ gone: Schema.Literals([0, 1]) })]);

export class Profiles extends Context.Service<Profiles>()("Profiles", {
  make: Effect.gen(function* () {
    const db = yield* Db;

    const isGone = Effect.fn("Profiles.isGone")(
      function* (profileId: ProfileId) {
        const rows = yield* db
          .query("SELECT NOT EXISTS (SELECT 1 FROM profiles WHERE id = ?1) AS gone", profileId)
          .pipe(Effect.retry({ times: 2 }));
        const [row] = yield* Schema.decodeUnknownEffect(Gone)(rows);
        return row.gone === 1;
      },
      Effect.catchTags({
        DbFailed: () =>
          Effect.logError("DbFailed").pipe(
            Effect.andThen(Effect.fail(new ServiceUnavailableError())),
          ),
        // A bad row is our bug.
        SchemaError: (error) => Effect.die(error),
      }),
    );

    return { isGone };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
