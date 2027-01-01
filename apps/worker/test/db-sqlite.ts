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
  const layer = Layer.succeed(Db, {
    query: (sql, ...params) =>
      Effect.try({
        try: () => {
          if (failures > 0) {
            failures -= 1;
            throw new Error("D1 is down");
          }
          return sqlite.query(sql).all(...params);
        },
        catch: () => new DbFailed(),
      }),
  });
  return {
    sqlite,
    layer,
    // The next `count` queries fail, as D1 would.
    failNext: (count: number) => {
      failures = count;
    },
  };
}
