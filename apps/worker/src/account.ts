// The parent's account, as the game shows it.
import { CONSENT_VERSION, Player } from "@laris/protocol/api";
import { NotYourProfileError, SignedOutError, SignInTooOldError } from "@laris/protocol/errors";
import { ProfileId } from "@laris/protocol/ids";
import type { ParentId } from "@laris/protocol/ids";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import type * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { Db, dbUnavailable } from "./db";
import { ResultColumns, resultsOf } from "./profiles";
import { Sessions } from "./sessions";

// How new a sign-in has to be for "Hapus akun".
const DELETE_WITHIN_MS = 10 * 60 * 1000;

const Bit = Schema.Literals([0, 1]);
const Left = Schema.Tuple([Schema.Struct({ parent: Bit, session: Bit, profile: Bit, own: Bit })]);

// As strict as the answer: an error of encoding the answer would hold the email.
const Rows = Schema.Array(
  Schema.Struct({
    email: Schema.String,
    consent_version: Schema.NullOr(Schema.Int),
    profile_id: Schema.NullOr(ProfileId),
    player: Schema.NullOr(Player),
    ...ResultColumns,
  }),
);

export class Account extends Context.Service<Account>()("Account", {
  make: Effect.gen(function* () {
    const db = yield* Db;
    const sessions = yield* Sessions;

    const load = Effect.fn("Account.load")(
      function* (parentId: ParentId) {
        const rows = yield* db.query(
          `SELECT a.email, a.consent_version, p.id AS profile_id, p.player, g.stage_id, g.stars, g.gold
           FROM parents a
           LEFT JOIN profiles p ON p.parent_id = a.id
           LEFT JOIN progress g ON g.profile_id = p.id
           WHERE a.id = ?1
           ORDER BY g.stage_id`,
          parentId,
        );
        const decoded = yield* Schema.decodeUnknownEffect(Rows)(rows);
        const [first] = decoded;
        // Deleted since the session was read.
        if (first === undefined) {
          return yield* new SignedOutError();
        }
        const results = resultsOf(decoded);
        return {
          email: first.email,
          consentNeeded: first.consent_version !== CONSENT_VERSION,
          profile:
            first.profile_id === null
              ? null
              : { id: first.profile_id, player: first.player, results },
        };
      },
      (effect) =>
        effect.pipe(
          Effect.retry({ times: 2, while: Predicate.isTagged("DbFailed") }),
          Effect.catchTags({
            DbFailed: dbUnavailable,
            // A bad row is our bug. The error would hold the email, so it is left out.
            SchemaError: () => Effect.die(new Error("BadAccountRow")),
          }),
        ),
    );

    // Takes the parent of this session with everything, if the sign-in is new enough and the profile
    // is this parent's. It answers without an error only when the account is not there any more.
    const remove = Effect.fn("Account.remove")(
      function* (parentId: ParentId, token: Redacted.Redacted, profileId: ProfileId) {
        const now = yield* Clock.currentTimeMillis;
        const tokenHash = yield* sessions.hash(token);
        // The sessions, the profile and the stars go with the parent.
        const deleted = yield* db.query(
          `DELETE FROM parents WHERE id = (
             SELECT s.parent_id FROM sessions s JOIN profiles p ON p.parent_id = s.parent_id
             WHERE s.token_hash = ?1 AND s.expires_at > ?2
               AND s.signed_in_at > ?2 - ${DELETE_WITHIN_MS} AND p.id = ?3
           ) RETURNING id`,
          tokenHash,
          now,
          profileId,
        );
        if (deleted.length > 0) {
          return;
        }
        const rows = yield* db.query(
          `SELECT EXISTS (SELECT 1 FROM parents WHERE id = ?1) AS parent,
             EXISTS (SELECT 1 FROM sessions WHERE token_hash = ?2 AND expires_at > ?3) AS session,
             EXISTS (SELECT 1 FROM profiles WHERE id = ?4) AS profile,
             EXISTS (SELECT 1 FROM profiles WHERE id = ?4 AND parent_id = ?1) AS own`,
          parentId,
          tokenHash,
          now,
          profileId,
        );
        const [left] = yield* Schema.decodeUnknownEffect(Left)(rows);
        // Gone already: an earlier try of this request was written, and its answer lost. A profile
        // that is still there is another parent's, and its account was not deleted.
        if (left.parent === 0 && left.profile === 0) {
          return;
        }
        if (left.parent === 1 && left.session === 0) {
          return yield* new SignedOutError();
        }
        return yield* left.own === 1
          ? new SignInTooOldError()
          : new NotYourProfileError({ profileId });
      },
      (effect) =>
        effect.pipe(
          Effect.retry({ times: 2, while: Predicate.isTagged("DbFailed") }),
          Effect.catchTags({
            DbFailed: dbUnavailable,
            // A bad row is our bug.
            SchemaError: () => Effect.die(new Error("BadAccountRow")),
          }),
        ),
    );

    return { load, remove };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
