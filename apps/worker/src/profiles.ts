import { CONSENT_VERSION, Player } from "@laris/protocol/api";
import type { CurrentParent, Results } from "@laris/protocol/api";
import { NoConsentError, NotYourProfileError } from "@laris/protocol/errors";
import { StageId } from "@laris/protocol/ids";
import type { ProfileId } from "@laris/protocol/ids";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import { Db, DbFailed, dbUnavailable } from "./db";

const Gone = Schema.Tuple([Schema.Struct({ gone: Schema.Literals([0, 1]) })]);

// The columns of one result, which are null for a profile without any.
export const ResultColumns = {
  stage_id: Schema.NullOr(StageId),
  stars: Schema.NullOr(Schema.Literals([1, 2, 3])),
  gold: Schema.NullOr(Schema.Literals([0, 1])),
};

const Columns = Schema.Struct(ResultColumns);

export const resultsOf = (rows: ReadonlyArray<typeof Columns.Type>) =>
  rows.flatMap(({ stage_id: stageId, stars, gold }) =>
    stageId === null || stars === null ? [] : [{ stageId, stars, gold: gold === 1 }],
  );

const CloudRows = Schema.Array(
  Schema.Struct({
    consent_version: Schema.NullOr(Schema.Int),
    player: Schema.NullOr(Player),
    ...ResultColumns,
  }),
);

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
        DbFailed: dbUnavailable,
        // A bad row is our bug.
        SchemaError: (error) => Effect.die(error),
      }),
    );

    // Keeps the best of what is sent and what is stored, and answers with that.
    const save = Effect.fn("Profiles.save")(
      function* (
        parent: typeof CurrentParent.Service,
        profileId: ProfileId,
        sent: { readonly results: typeof Results.Type; readonly player?: typeof Player.Type },
      ) {
        if (parent.consentVersion !== CONSENT_VERSION) {
          return yield* new NoConsentError();
        }
        const { parentId } = parent;
        const now = yield* Clock.currentTimeMillis;
        // Each statement checks the parent and the consent again, which may have changed since.
        const choice =
          sent.player === undefined
            ? []
            : [
                [
                  `UPDATE profiles SET player = ?3
                   WHERE id = ?1 AND parent_id =
                     (SELECT id FROM parents WHERE id = ?2 AND consent_version = ?4)`,
                  profileId,
                  parentId,
                  sent.player,
                  CONSENT_VERSION,
                ] as const,
              ];
        const writes = [
          ...choice,
          ...sent.results.map(
            ({ stageId, stars, gold }) =>
              [
                `INSERT INTO progress (profile_id, stage_id, stars, gold, updated_at)
                 SELECT p.id, ?3, ?4, ?5, ?6 FROM profiles p
                 JOIN parents a ON a.id = p.parent_id
                 WHERE p.id = ?1 AND p.parent_id = ?2 AND a.consent_version = ?7
                 ON CONFLICT (profile_id, stage_id) DO UPDATE SET
                   stars = max(stars, excluded.stars),
                   gold = max(gold, excluded.gold),
                   updated_at = excluded.updated_at
                 WHERE excluded.stars > stars OR excluded.gold > gold`,
                profileId,
                parentId,
                stageId,
                stars,
                gold ? 1 : 0,
                now,
                CONSENT_VERSION,
              ] as const,
          ),
        ];
        const read = [
          `SELECT a.consent_version, p.player, g.stage_id, g.stars, g.gold FROM profiles p
           JOIN parents a ON a.id = p.parent_id
           LEFT JOIN progress g ON g.profile_id = p.id
           WHERE p.id = ?1 AND p.parent_id = ?2
           ORDER BY g.stage_id`,
          profileId,
          parentId,
        ] as const;
        // One batch, so that no deletion comes between: "not yours" then says that nothing was
        // written, and the client may take its join back.
        // A try that D1 reported as failed may have been written all the same.
        let failed = false;
        const answers = yield* db.batch([...writes, read]).pipe(
          Effect.tapError(() =>
            Effect.sync(() => {
              failed = true;
            }),
          ),
          Effect.retry({ times: 2 }),
        );
        const decoded = yield* Schema.decodeUnknownEffect(CloudRows)(answers.at(-1));
        const [first] = decoded;
        // A refusal tells the client that nothing was written, which only a first try can say.
        if (failed && first?.consent_version !== CONSENT_VERSION) {
          return yield* new DbFailed();
        }
        // Deleted, or another parent's.
        if (first === undefined) {
          return yield* new NotYourProfileError({ profileId });
        }
        // It changed after the session was read, and then the writes did nothing.
        if (first.consent_version !== CONSENT_VERSION) {
          return yield* new NoConsentError();
        }
        return { player: first.player, results: resultsOf(decoded) };
      },
      Effect.catchTags({
        DbFailed: dbUnavailable,
        // A bad row is our bug.
        SchemaError: () => Effect.die(new Error("BadProgressRow")),
      }),
    );

    return { isGone, save };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}
