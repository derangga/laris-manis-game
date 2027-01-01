import type * as Cloudflare from "@alchemy.run/cloudflare";
import { RuntimeContext } from "alchemy/RuntimeContext";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

// Never sent to the client, and it holds nothing, so that a log of it cannot hold data.
export class DbFailed extends Schema.TaggedError<DbFailed>()("DbFailed", {}) {}

export class Db extends Context.Service<
  Db,
  {
    // A write answers with no rows.
    readonly query: (
      sql: string,
      ...params: Array<string | number | null>
    ) => Effect.Effect<ReadonlyArray<unknown>, DbFailed>;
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
  });
