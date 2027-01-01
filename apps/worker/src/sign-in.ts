// The end of every sign-in: Google's and the one for local work.
import { OtherParentError } from "@laris/protocol/errors";
import { ParentId } from "@laris/protocol/ids";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import type * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { Db, dbUnavailable } from "./db";
import type { Identity } from "./google";
import { Sessions } from "./sessions";

const Parent = Schema.Tuple([Schema.Struct({ id: ParentId })]);

export class SignIn extends Context.Service<SignIn>()("SignIn", {
  make: Effect.gen(function* () {
    const db = yield* Db;
    const random = yield* SecureRandom.SecureRandom;
    const sessions = yield* Sessions;

    // `current` is the token that this browser has now. Answers with the token of a new session.
    const finish = Effect.fn("SignIn.finish")(
      function* (identity: Identity, current: Option.Option<Redacted.Redacted>) {
        // A browser with a session signs in again only as the same parent.
        if (Option.isSome(current)) {
          const session = yield* sessions.find(current.value);
          if (Option.isSome(session) && session.value.google_sub !== identity.sub) {
            return yield* new OtherParentError();
          }
        }
        // By Google's ID, never by email.
        const rows = yield* db.query(
          `INSERT INTO parents (id, google_sub, email, created_at) VALUES (?1, ?2, ?3, ?4)
           ON CONFLICT (google_sub) DO UPDATE SET email = excluded.email
           RETURNING id`,
          yield* random.uuidV4(),
          identity.sub,
          identity.email,
          yield* Clock.currentTimeMillis,
        );
        const [parent] = yield* Schema.decodeUnknownEffect(Parent)(rows);
        return yield* sessions.start(parent.id, current);
      },
      (effect) =>
        effect.pipe(
          Effect.retry({ times: 2, while: Predicate.isTagged("DbFailed") }),
          Effect.catchTags({
            DbFailed: dbUnavailable,
            // A bad row is our bug.
            SchemaError: () => Effect.die(new Error("BadParentRow")),
          }),
        ),
    );

    return { finish };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
