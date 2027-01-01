// The parent's answer to the consent text.
import { CONSENT_VERSION } from "@laris/protocol/api";
import { ConsentVersionError } from "@laris/protocol/errors";
import type { ParentId } from "@laris/protocol/ids";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import type * as Redacted from "effect/Redacted";
import { Account } from "./account";
import { Db, dbUnavailable } from "./db";
import { Sessions } from "./sessions";

export class Consent extends Context.Service<Consent>()("Consent", {
  make: Effect.gen(function* () {
    const db = yield* Db;
    const random = yield* SecureRandom.SecureRandom;
    const account = yield* Account;
    const sessions = yield* Sessions;

    // Saves the version and the time, and creates the profile. Again, also at once, changes nothing.
    const accept = Effect.fn("Consent.accept")(
      function* (parentId: ParentId, version: number) {
        if (version !== CONSENT_VERSION) {
          return yield* new ConsentVersionError({ currentVersion: CONSENT_VERSION });
        }
        const now = yield* Clock.currentTimeMillis;
        yield* db
          .batch([
            [
              `UPDATE parents SET consent_version = ?2, consented_at = ?3
               WHERE id = ?1 AND consent_version IS NOT ?2`,
              parentId,
              version,
              now,
            ],
            [
              `INSERT INTO profiles (id, parent_id, created_at)
               SELECT ?2, id, ?3 FROM parents
               WHERE id = ?1 AND consented_at IS NOT NULL
                 AND NOT EXISTS (SELECT 1 FROM profiles WHERE parent_id = ?1)`,
              parentId,
              yield* random.uuidV4(),
              now,
            ],
          ])
          .pipe(Effect.retry({ times: 2 }));
        const { profile } = yield* account.load(parentId);
        if (profile === null) {
          // The batch made one for a parent who is there.
          return yield* Effect.die(new Error("NoProfileAfterConsent"));
        }
        return profile;
      },
      Effect.catchTag("DbFailed", dbUnavailable),
    );

    // "Tidak setuju": a parent who never agreed is deleted, and each one is signed out.
    const decline = Effect.fn("Consent.decline")(
      function* (parentId: ParentId, token: Option.Option<Redacted.Redacted>) {
        const end = Option.isSome(token) ? [yield* sessions.ending(token.value)] : [];
        yield* db
          .batch([
            // Never one who agreed to any version. The sessions of a deleted parent go with them.
            ["DELETE FROM parents WHERE id = ?1 AND consented_at IS NULL", parentId],
            ...end,
          ])
          .pipe(Effect.retry({ times: 2 }));
      },
      Effect.catchTag("DbFailed", dbUnavailable),
    );

    return { accept, decline };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
