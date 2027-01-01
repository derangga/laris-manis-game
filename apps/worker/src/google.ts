// Google's side of sign-in. The identity is read from the ID token that Google's token endpoint
// answers with: one request, no access token to keep or send, and nothing from the browser. It needs
// no signature check, because it comes over TLS from Google itself, in answer to our secret (OpenID
// Connect Core 3.1.3.7). No Google token is stored.
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Base64Url from "effect/encoding/Base64Url";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpClientResponse from "effect/http/HttpClientResponse";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import type { GoogleSettings } from "./config";

// No setting may change these, because that setting would be a way in.
const AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

export class GoogleNotSetUp extends Schema.TaggedError<GoogleNotSetUp>()("GoogleNotSetUp", {}) {}

// Only a reason from this list, so that a log of it cannot hold data.
export class GoogleFailed extends Schema.TaggedError<GoogleFailed>()("GoogleFailed", {
  reason: Schema.Literals(["Unreachable", "Refused", "BadAnswer"]),
}) {}

export type Identity = { readonly sub: string; readonly email: string };

const TokenAnswer = Schema.Struct({ id_token: Schema.String });

const Claims = Schema.fromJsonString(
  Schema.Struct({
    iss: Schema.Literals(["https://accounts.google.com", "accounts.google.com"]),
    aud: Schema.String,
    exp: Schema.Number,
    nonce: Schema.String,
    sub: Schema.NonEmptyString,
    email: Schema.NonEmptyString,
  }),
);

export class GoogleAuth extends Context.Service<
  GoogleAuth,
  {
    // Where the browser goes to pick an account.
    readonly authorizeUrl: (ask: {
      redirectUri: string;
      state: string;
      challenge: string;
      nonce: string;
    }) => Effect.Effect<string, GoogleNotSetUp>;
    // Who came back, for the code that the browser brought. Google takes a code once.
    readonly identity: (answer: {
      code: string;
      verifier: string;
      nonce: string;
      redirectUri: string;
    }) => Effect.Effect<Identity, GoogleNotSetUp | GoogleFailed>;
  }
>()("GoogleAuth") {}

const failed = (reason: GoogleFailed["reason"]) => Effect.fail(new GoogleFailed({ reason }));

// Their errors hold the request, with the secret and the code, so only a reason goes on.
const readClaims = (idToken: string) =>
  Effect.fromResult(Base64Url.decodeString(idToken.split(".")[1] ?? "")).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Claims)),
    Effect.catchTags({
      EncodingError: () => failed("BadAnswer"),
      SchemaError: () => failed("BadAnswer"),
    }),
  );

export const layerGoogleAuth = (settings: GoogleSettings) =>
  Layer.effect(
    GoogleAuth,
    Effect.gen(function* () {
      const http = yield* HttpClient.HttpClient;
      const setUp = Option.match(settings, {
        onNone: () => Effect.fail(new GoogleNotSetUp()),
        onSome: Effect.succeed,
      });

      const exchange = (form: Record<string, string>) =>
        Effect.gen(function* () {
          const response = yield* http
            .execute(
              HttpClientRequest.post(TOKEN_URL).pipe(
                HttpClientRequest.acceptJson,
                HttpClientRequest.bodyUrlParams(form),
              ),
            )
            .pipe(Effect.catchTag("HttpClientError", () => failed("Unreachable")));
          if (response.status >= 500) {
            return yield* failed("Unreachable");
          }
          if (response.status !== 200) {
            return yield* failed("Refused");
          }
          return yield* HttpClientResponse.schemaBodyJson(TokenAnswer)(response).pipe(
            Effect.catchTags({
              HttpClientError: () => failed("BadAnswer"),
              SchemaError: () => failed("BadAnswer"),
            }),
          );
        });

      return {
        authorizeUrl: Effect.fn("GoogleAuth.authorizeUrl")(function* (ask) {
          const { clientId } = yield* setUp;
          const url = new URL(AUTHORIZE_URL);
          url.search = new URLSearchParams({
            client_id: clientId,
            redirect_uri: ask.redirectUri,
            response_type: "code",
            scope: "openid email",
            // A shared phone shows which account is taken.
            prompt: "select_account",
            state: ask.state,
            nonce: ask.nonce,
            code_challenge: ask.challenge,
            code_challenge_method: "S256",
          }).toString();
          return url.toString();
        }),

        identity: Effect.fn("GoogleAuth.identity")(function* (answer) {
          const { clientId, clientSecret } = yield* setUp;
          const once = exchange({
            grant_type: "authorization_code",
            client_id: clientId,
            client_secret: Redacted.value(clientSecret),
            code: answer.code,
            code_verifier: answer.verifier,
            redirect_uri: answer.redirectUri,
          });
          const { id_token: idToken } = yield* once.pipe(
            Effect.catchIf(
              (error) => error.reason === "Unreachable",
              // The first request may have used up the code. A "Refused" after it would hide why.
              (first) =>
                once.pipe(
                  Effect.retry({ times: 1, while: (error) => error.reason === "Unreachable" }),
                  Effect.mapError(() => first),
                ),
            ),
            Effect.timeoutOrElse({
              duration: "10 seconds",
              orElse: () => failed("Unreachable"),
            }),
          );
          const claims = yield* readClaims(idToken);
          const now = yield* Clock.currentTimeMillis;
          if (
            claims.aud !== clientId ||
            claims.exp * 1000 <= now ||
            claims.nonce !== answer.nonce
          ) {
            return yield* failed("BadAnswer");
          }
          return { sub: claims.sub, email: claims.email };
        }),
      };
    }),
  );
