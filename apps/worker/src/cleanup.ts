import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import { Db } from "./db";

// Once a day: ended sessions, and parents who signed in but did not agree within 30 days.
export const cleanup = Effect.fn("cleanup")(
  function* () {
    const db = yield* Db;
    const now = yield* Clock.currentTimeMillis;
    yield* db.query("DELETE FROM sessions WHERE expires_at <= ?1", now);
    yield* db.query(
      "DELETE FROM parents WHERE consented_at IS NULL AND created_at < ?1 - 2592000000",
      now,
    );
  },
  // The next day runs it again.
  Effect.catchTag("DbFailed", () => Effect.logError("DbFailed")),
);
