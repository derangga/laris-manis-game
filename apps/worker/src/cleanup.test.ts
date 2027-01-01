import { expect, test } from "bun:test";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as TestClock from "effect/testing/TestClock";
import { memoryDb } from "../test/db-sqlite";
import { cleanup } from "./cleanup";

const DAY = 86_400_000;
const NOW = 100 * DAY;

function run(db: ReturnType<typeof memoryDb>, logged: Array<unknown> = []) {
  const capture = Logger.make(({ message }) => {
    logged.push(message);
  });
  return Effect.runPromise(
    TestClock.setTime(NOW).pipe(
      Effect.andThen(cleanup()),
      Effect.provide(Layer.mergeAll(db.layer, TestClock.layer(), Logger.layer([capture]))),
    ),
  );
}

function seeded() {
  const db = memoryDb();
  const parent = (id: string, consentedAt: number | null, createdAt: number) => {
    db.sqlite
      .query("INSERT INTO parents VALUES (?1, ?1, 'e', iif(?2 IS NULL, NULL, 1), ?2, ?3)")
      .run(id, consentedAt, createdAt);
  };
  const session = (token: string, parentId: string, expiresAt: number) => {
    db.sqlite.query("INSERT INTO sessions VALUES (?1, ?2, 0, ?3)").run(token, parentId, expiresAt);
  };
  parent("agreed-long-ago", 1, 0);
  parent("never-31-days", null, NOW - 31 * DAY);
  parent("never-29-days", null, NOW - 29 * DAY);
  session("ended", "agreed-long-ago", NOW);
  session("open", "agreed-long-ago", NOW + 1);
  session("of-never", "never-31-days", NOW + DAY);
  const ids = (sql: string) => db.sqlite.query<{ id: string }, []>(sql).all();
  return {
    db,
    parents: () => ids("SELECT id FROM parents ORDER BY id").map((row) => row.id),
    sessions: () => ids("SELECT token_hash AS id FROM sessions ORDER BY 1").map((row) => row.id),
  };
}

test("deletes ended sessions, and parents who did not agree within 30 days", async () => {
  const { db, parents, sessions } = seeded();
  await run(db);
  expect(parents()).toEqual(["agreed-long-ago", "never-29-days"]);
  expect(sessions()).toEqual(["open"]);
});

test("logs a failure by its name only, and the next run does the work", async () => {
  const { db, parents, sessions } = seeded();
  const logged: Array<unknown> = [];
  db.failNext(1);
  await run(db, logged);
  expect(logged).toEqual([["DbFailed"]]);
  expect(sessions()).toHaveLength(3);

  await run(db, logged);
  expect(parents()).toEqual(["agreed-long-ago", "never-29-days"]);
  expect(sessions()).toEqual(["open"]);
});
