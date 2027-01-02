import { Database } from "bun:sqlite";
import { readdirSync, readFileSync } from "node:fs";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import { Db, DbFailed } from "../src/db";

const migrations = new URL("../migrations/", import.meta.url);

// `Db` on SQLite in memory, with the real migrations and foreign keys on, as in D1.
export function memoryDb() {
  const sqlite = new Database(":memory:");
  sqlite.run("PRAGMA foreign_keys = ON");
  for (const name of readdirSync(migrations).toSorted()) {
    sqlite.run(readFileSync(new URL(name, migrations), "utf8"));
  }
  let failures = 0;
  let around: { before?: () => void; after?: () => void } | undefined;
  const run = <A>(work: () => A) =>
    Effect.try({
      try: () => {
        if (failures > 0) {
          failures -= 1;
          throw new Error("D1 is down");
        }
        return work();
      },
      catch: () => new DbFailed(),
    });
  const layer = Layer.succeed(Db, {
    query: (sql, ...params) => run(() => sqlite.query(sql).all(...params)),
    // One transaction, as a D1 batch is.
    batch: (statements) =>
      Effect.suspend(() => {
        const hook = around;
        around = undefined;
        hook?.before?.();
        return run(
          sqlite.transaction(() =>
            statements.map(([sql, ...params]) => sqlite.query(sql).all(...params)),
          ),
        ).pipe(
          // An `after` that throws: written, and reported as failed.
          Effect.tap(() => Effect.try({ try: () => hook?.after?.(), catch: () => new DbFailed() })),
        );
      }),
  });
  return {
    sqlite,
    layer,
    // The next `count` queries and batches fail, as D1 would.
    failNext: (count: number) => {
      failures = count;
    },
    // Runs around the next batch, so that a test can act between the queries of one request.
    aroundNextBatch: (hook: NonNullable<typeof around>) => {
      around = hook;
    },
  };
}
