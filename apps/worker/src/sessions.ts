// The sessions in D1. The browser holds the token, and D1 holds only its hash.
import { SignedOutError } from "@laris/protocol/errors";
import { CurrentParent, SignedIn } from "@laris/protocol/api";
import { ParentId } from "@laris/protocol/ids";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Digest from "effect/crypto/Digest";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as Base64Url from "effect/encoding/Base64Url";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as HttpEffect from "effect/http/HttpEffect";
import * as HttpServerRequest from "effect/http/HttpServerRequest";
import { SESSION_MS } from "./cookies";
import type { Cookies } from "./cookies";
import { Db, dbUnavailable } from "./db";

// The end moves when less than this is left, so at most once a day.
const SLIDE_BELOW_MS = SESSION_MS - 86_400_000;

const Rows = Schema.Array(
  Schema.Struct({
    parent_id: ParentId,
    signed_in_at: Schema.Int,
    google_sub: Schema.String,
    consent_version: Schema.NullOr(Schema.Int),
  }),
);

// The token of the session cookie that this request brought.
export const sessionToken = (cookies: Cookies) =>
  HttpServerRequest.HttpServerRequest.pipe(
    Effect.map((request) =>
      Option.map(Option.fromNullishOr(request.cookies[cookies.session.name]), Redacted.make),
    ),
  );

export class Sessions extends Context.Service<Sessions>()("Sessions", {
  make: Effect.gen(function* () {
    const db = yield* Db;
    const digest = yield* Digest.Digest;
    const random = yield* SecureRandom.SecureRandom;

    const hash = (token: Redacted.Redacted) =>
      digest.digestHex(Digest.sha256, new TextEncoder().encode(Redacted.value(token)));

    // The session of this token, if it has not ended.
    const find = Effect.fn("Sessions.find")(
      function* (token: Redacted.Redacted) {
        const rows = yield* db.query(
          `SELECT s.parent_id, s.signed_in_at, a.google_sub, a.consent_version
           FROM sessions s JOIN parents a ON a.id = s.parent_id
           WHERE s.token_hash = ?1 AND s.expires_at > ?2`,
          yield* hash(token),
          yield* Clock.currentTimeMillis,
        );
        const [row] = yield* Schema.decodeUnknownEffect(Rows)(rows);
        return Option.fromUndefinedOr(row);
      },
      // A bad row is our bug. The error would hold Google's ID, so it is left out.
      Effect.catchTag("SchemaError", () => Effect.die(new Error("BadSessionRow"))),
    );

    // Moves the end to 90 days from now, at most once a day. True when it moved.
    const slide = Effect.fn("Sessions.slide")(function* (token: Redacted.Redacted) {
      const rows = yield* db.query(
        `UPDATE sessions SET expires_at = ?2 + ${SESSION_MS}
         WHERE token_hash = ?1 AND expires_at > ?2 AND expires_at <= ?2 + ${SLIDE_BELOW_MS}
         RETURNING token_hash`,
        yield* hash(token),
        yield* Clock.currentTimeMillis,
      );
      return rows.length > 0;
    });

    // The statement that ends it, also for a batch.
    const ending = Effect.fnUntraced(function* (token: Redacted.Redacted) {
      return ["DELETE FROM sessions WHERE token_hash = ?1", yield* hash(token)] as const;
    });

    // A new session, in place of the one that the browser had.
    const start = Effect.fn("Sessions.start")(function* (
      parentId: ParentId,
      replaced: Option.Option<Redacted.Redacted>,
    ) {
      const token = Redacted.make(Base64Url.encode(yield* random.randomBytes(32)));
      const now = yield* Clock.currentTimeMillis;
      const old = Option.isSome(replaced) ? [yield* ending(replaced.value)] : [];
      yield* db.batch([
        ...old,
        [
          `INSERT INTO sessions (token_hash, parent_id, signed_in_at, expires_at)
           VALUES (?1, ?2, ?3, ?3 + ${SESSION_MS})`,
          yield* hash(token),
          parentId,
          now,
        ],
      ]);
      return token;
    });

    const end = Effect.fn("Sessions.end")(function* (token: Redacted.Redacted) {
      yield* db.query(...(yield* ending(token)));
    });

    return { hash, find, slide, start, ending, end };
  }),
}) {
  static readonly layer = Layer.effect(this, this.make);
}

// Reads the session cookie for every endpoint that needs a parent.
export const layerSignedIn = (cookies: Cookies) =>
  Layer.effect(
    SignedIn,
    Effect.gen(function* () {
      const sessions = yield* Sessions;

      const read = Effect.fn("SignedIn.read")(
        function* () {
          const token = yield* sessionToken(cookies);
          if (Option.isNone(token)) {
            return yield* new SignedOutError();
          }
          const session = yield* sessions.find(token.value);
          if (Option.isNone(session)) {
            return yield* new SignedOutError();
          }
          return { token: token.value, session: session.value };
        },
        // Never "signed out": the client treats that differently.
        (effect) =>
          effect.pipe(
            Effect.retry({ times: 2, while: Predicate.isTagged("DbFailed") }),
            Effect.catchTag("DbFailed", dbUnavailable),
          ),
      );

      // The cookie is sent again when the end moved, so that it lives as long as the session.
      const keepAlive = Effect.fn("SignedIn.keepAlive")(
        function* (token: Redacted.Redacted) {
          if (yield* sessions.slide(token)) {
            yield* HttpEffect.appendPreResponseHandler((_request, response) =>
              Effect.succeed(cookies.session.set(Redacted.value(token))(response)),
            );
          }
        },
        // The next request moves it.
        Effect.catchTag("DbFailed", () => Effect.logError("DbFailed")),
      );

      return (httpEffect) =>
        Effect.gen(function* () {
          const { token, session } = yield* read();
          yield* keepAlive(token);
          return yield* Effect.provideService(httpEffect, CurrentParent, {
            parentId: session.parent_id,
            signedInAt: session.signed_in_at,
            consentVersion: session.consent_version,
          });
        });
    }),
  );
