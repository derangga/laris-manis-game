import type * as Cloudflare from "@alchemy.run/cloudflare";
import { ServiceUnavailableError } from "@laris/protocol/errors";
import { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

// Never sent to the client, and it holds nothing, so that a log of it cannot hold data.
export class DbFailed extends Schema.TaggedError<DbFailed>()("DbFailed", {}) {}

// What the client hears when D1 does not answer. Only the name is logged.
export const dbUnavailable = () =>
  Effect.logError("DbFailed").pipe(Effect.andThen(Effect.fail(new ServiceUnavailableError())));

export type Statement = readonly [sql: string, ...params: Array<string | number | null>];

export class Db extends Context.Service<
  Db,
  {
    // A write answers with no rows.
    readonly query: (
      sql: string,
      ...params: Array<string | number | null>
    ) => Effect.Effect<ReadonlyArray<unknown>, DbFailed>;
    // All of them are written, or none. Answers with the rows of each, in the order of the statements.
    readonly batch: (
      statements: ReadonlyArray<Statement>,
    ) => Effect.Effect<ReadonlyArray<ReadonlyArray<unknown>>, DbFailed>;
  }
>()("Db") {}

export const layerD1 = (d1: Cloudflare.D1.QueryDatabaseClient) =>
  Layer.succeed(Db, {
    query: (sql, ...params) =>
      d1.raw.pipe(
        Effect.flatMap((database) =>
          Effect.tryPromise({
            try: () =>
              database
                .prepare(sql)
                .bind(...params)
                .all(),
            catch: () => new DbFailed(),
          }),
        ),
        Effect.map((result) => result.results),
        // It exists only in the types. The binding reads the environment of the Worker.
        Effect.provide(RuntimeContext.phantom),
      ),
    batch: (statements) =>
      d1.raw.pipe(
        Effect.flatMap((database) =>
          Effect.tryPromise({
            try: () =>
              database.batch(
                statements.map(([sql, ...params]) => database.prepare(sql).bind(...params)),
              ),
            catch: () => new DbFailed(),
          }),
        ),
        Effect.map((answers) => answers.map(({ results }) => results)),
        Effect.provide(RuntimeContext.phantom),
      ),
  });
