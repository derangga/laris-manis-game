// The parent's account, as the game shows it.
import { CONSENT_VERSION, Player } from "@laris/protocol/api";
import { SignedOutError } from "@laris/protocol/errors";
import { ProfileId, StageId } from "@laris/protocol/ids";
import type { ParentId } from "@laris/protocol/ids";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import { Db, dbUnavailable } from "./db";

// As strict as the answer: an error of encoding the answer would hold the email.
const Rows = Schema.Array(
  Schema.Struct({
    email: Schema.String,
    consent_version: Schema.NullOr(Schema.Int),
    profile_id: Schema.NullOr(ProfileId),
    player: Schema.NullOr(Player),
    stage_id: Schema.NullOr(StageId),
    stars: Schema.NullOr(Schema.Literals([1, 2, 3])),
    gold: Schema.NullOr(Schema.Literals([0, 1])),
  }),
);

export class Account extends Context.Service<Account>()("Account", {
  make: Effect.gen(function* () {
    const db = yield* Db;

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
        const results = decoded.flatMap(({ stage_id: stageId, stars, gold }) =>
          stageId === null || stars === null ? [] : [{ stageId, stars, gold: gold === 1 }],
        );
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

    return { load };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
