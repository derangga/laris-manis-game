import * as HttpServerResponse from "effect/http/HttpServerResponse";

// How long a try to sign in and a session last, for the cookie and for what it holds.
export const SIGN_IN_MS = 15 * 60 * 1000;
export const SESSION_MS = 90 * 24 * 60 * 60 * 1000;

// One cookie. Lax, not Strict: Google sends the browser back from another site.
const cookie = (secure: boolean, name: string, maxAge: number) => {
  // `__Host-` needs Secure, and keeps other sites of the domain from setting the cookie.
  const full = secure ? `__Host-${name}` : name;
  const options = { httpOnly: true, secure, sameSite: "lax", path: "/" } as const;
  return {
    name: full,
    set: (value: string) => (response: HttpServerResponse.HttpServerResponse) =>
      HttpServerResponse.setCookieUnsafe(response, full, value, { ...options, maxAge }),
    expire: (response: HttpServerResponse.HttpServerResponse) =>
      HttpServerResponse.expireCookieUnsafe(response, full, options),
  };
};

export const cookiesFor = (secure: boolean) => ({
  session: cookie(secure, "laris_session", SESSION_MS),
  // Holds one try to sign in with Google.
  signIn: cookie(secure, "laris_signin", SIGN_IN_MS),
});

export type Cookies = ReturnType<typeof cookiesFor>;
