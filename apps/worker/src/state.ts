// What one try to sign in needs again after Google, in a cookie that only we can sign.
import * as Clock from "effect/Clock";
import * as Mac from "effect/crypto/Mac";
import * as Effect from "effect/Effect";
import * as Base64Url from "effect/encoding/Base64Url";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import { SIGN_IN_MS } from "./cookies";

export const SignInState = Schema.Struct({
  state: Schema.String,
  verifier: Schema.String,
  nonce: Schema.String,
  // The browser drops the cookie then, but a copy of it must end too.
  endsAt: Schema.Number,
});
export type SignInState = typeof SignInState.Type;

// It holds nothing, so that a log of it cannot hold data.
export class BadState extends Schema.TaggedError<BadState>()("BadState", {}) {}

const Json = Schema.fromJsonString(SignInState);
const bytes = (text: string) => new TextEncoder().encode(text);
const hmacKey = (secret: Redacted.Redacted) =>
  Mac.key(Mac.hmacSha256, bytes(Redacted.value(secret)));

export const sealState = Effect.fn("state.seal")(
  function* (secret: Redacted.Redacted, content: Omit<SignInState, "endsAt">) {
    const mac = yield* Mac.Mac;
    const endsAt = (yield* Clock.currentTimeMillis) + SIGN_IN_MS;
    const body = Base64Url.encode(yield* Schema.encodeEffect(Json)({ ...content, endsAt }));
    const tag = yield* mac.sign(yield* hmacKey(secret), bytes(body));
    return `${body}.${Base64Url.encode(tag)}`;
  },
  // A key of 32 bytes or more signs, so a failure is our bug.
  Effect.orDie,
);

export const openState = Effect.fn("state.open")(
  function* (secret: Redacted.Redacted, value: string) {
    const mac = yield* Mac.Mac;
    const [body = "", tag = ""] = value.split(".");
    const signed = yield* mac.verify(
      yield* hmacKey(secret),
      yield* Effect.fromResult(Base64Url.decode(tag)),
      bytes(body),
    );
    if (!signed) {
      return yield* new BadState();
    }
    const json = yield* Effect.fromResult(Base64Url.decodeString(body));
    const content = yield* Schema.decodeUnknownEffect(Json)(json);
    if (content.endsAt <= (yield* Clock.currentTimeMillis)) {
      return yield* new BadState();
    }
    return content;
  },
  Effect.catchTags({
    EncodingError: () => Effect.fail(new BadState()),
    SchemaError: () => Effect.fail(new BadState()),
    CryptoError: () => Effect.die(new Error("CryptoError")),
  }),
);
