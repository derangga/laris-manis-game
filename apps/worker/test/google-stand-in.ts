// Google's token endpoint on this computer, with the checks that Google makes.
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Schema from "effect/Schema";
import * as FetchHttpClient from "effect/http/FetchHttpClient";

export const CLIENT_ID = "stand-in.apps.googleusercontent.com";
export const CLIENT_SECRET = "made-up-client-secret-9f3a";

export type Person = { sub: string; email: string };

type Grant = { challenge: string; nonce: string; redirectUri: string; person: Person };

// The claims of an ID token, each of which a test may change or leave out.
export type Claims = {
  iss?: string;
  aud?: string;
  exp?: number;
  nonce?: string;
  sub?: string;
  email?: string | undefined;
};

const base64url = (value: Claims | { alg: string }) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

export const idToken = (claims: Claims) =>
  `${base64url({ alg: "RS256" })}.${base64url(claims)}.c2lnbmF0dXJl`;

export function googleStandIn(options: { seen?: (secret: string) => void } = {}) {
  const grants = new Map<string, Grant>();
  const used = new Set<string>();
  const forms: Array<Record<string, string>> = [];
  const urls: Array<string> = [];
  // Taken first, before the real answer: a status to fail with, or a body to answer with.
  const next: Array<{ status: number; body?: Schema.Json }> = [];
  // Changes the claims of the next tokens, as a token that is not meant for us would differ.
  let tamper: Claims = {};
  let silent = false;

  const server = Bun.serve({
    port: 0,
    fetch: async (request) => {
      const form = Object.fromEntries(new URLSearchParams(await request.text()));
      forms.push(form);
      if (silent) {
        return new Promise<Response>(() => {});
      }
      const forced = next.shift();
      if (forced) {
        return Response.json(forced.body ?? { error: "forced" }, { status: forced.status });
      }
      const code = form.code ?? "";
      const grant = grants.get(code);
      const challenge = new Bun.CryptoHasher("sha256")
        .update(form.code_verifier ?? "")
        .digest("base64url");
      if (
        !grant ||
        used.has(code) ||
        form.grant_type !== "authorization_code" ||
        form.client_id !== CLIENT_ID ||
        form.client_secret !== CLIENT_SECRET ||
        form.redirect_uri !== grant.redirectUri ||
        challenge !== grant.challenge
      ) {
        return Response.json({ error: "invalid_grant" }, { status: 400 });
      }
      used.add(code);
      const token = idToken({
        iss: "https://accounts.google.com",
        aud: CLIENT_ID,
        exp: Math.floor(Date.now() / 1000) + 3600,
        nonce: grant.nonce,
        ...grant.person,
        ...tamper,
      });
      options.seen?.(token);
      return Response.json({ id_token: token, access_token: "ya29.unused", token_type: "Bearer" });
    },
  });

  let codes = 0;
  return {
    forms,
    urls,
    next,
    tamper: (claims: Claims) => {
      tamper = claims;
    },
    never: () => {
      silent = true;
    },
    // What the parent does on Google's page: pick an account. Answers with the code.
    consent: (location: string, person: Person) => {
      const asked = new URL(location).searchParams;
      const code = `4/0made-up-code-${(codes += 1)}-${crypto.randomUUID()}`;
      grants.set(code, {
        challenge: asked.get("code_challenge") ?? "",
        nonce: asked.get("nonce") ?? "",
        redirectUri: asked.get("redirect_uri") ?? "",
        person,
      });
      return code;
    },
    // The real client code, sent here instead of to Google.
    http: FetchHttpClient.layer.pipe(
      Layer.provide(
        Layer.succeed(
          FetchHttpClient.Fetch,
          Object.assign(
            (input: Request | URL | string, init?: RequestInit) => {
              const url = new URL(new Request(input).url);
              urls.push(url.href);
              return fetch(new URL(url.pathname, server.url), init);
            },
            { preconnect: fetch.preconnect },
          ),
        ),
      ),
    ),
    stop: () => Effect.promise(() => server.stop(true)),
  };
}
