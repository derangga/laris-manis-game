import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import type * as Schema from "effect/Schema";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import { config, COOKIE_KEY, ENV, HOME, landed, serve } from "../test/app";
import { idToken } from "../test/google-stand-in";
import { GoogleAuth, layerGoogleAuth } from "./google";

const DAY = 86_400_000;
const NOW = Date.parse("2027-01-01T00:00:00Z");

const ADA = { sub: "110169484474386276334", email: "ada.lovelace@example.com" };
const BUDI = { sub: "998877665544332211009", email: "budi.santoso@example.com" };

const SESSION = "__Host-laris_session";
const SIGN_IN = "__Host-laris_signin";

const apps: Array<ReturnType<typeof serve>> = [];
const app = (options?: Parameters<typeof serve>[0]) => {
  const made = serve(options);
  apps.push(made);
  return made;
};

// Every test of the flows searches every log for every secret that it saw.
afterEach(async () => {
  setSystemTime();
  const leaks = apps.flatMap((made) => made.leaks());
  await Promise.all(apps.splice(0).map((made) => made.close()));
  expect(leaks).toEqual([]);
});

const setCookie = (response: Response, name: string) =>
  response.headers.getSetCookie().find((line) => line.startsWith(`${name}=`));

const cleared = (response: Response) =>
  expect(setCookie(response, SIGN_IN)).toContain(`${SIGN_IN}=; Max-Age=0; Path=/;`);

const sha256 = (text: string) => new Bun.CryptoHasher("sha256").update(text).digest("hex");

describe("Google sign-in", () => {
  test("sends the browser to Google with a state, a nonce and PKCE", async () => {
    const { browser } = app();
    const { response, location } = await browser().start();
    expect(response.status).toBe(302);

    const url = new URL(location);
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: ENV.GOOGLE_CLIENT_ID,
      redirect_uri: `${HOME}/auth/google/callback`,
      response_type: "code",
      scope: "openid email",
      prompt: "select_account",
      state: expect.stringMatching(/^[\w-]{43}$/),
      nonce: expect.stringMatching(/^[\w-]{43}$/),
      code_challenge: expect.stringMatching(/^[\w-]{43}$/),
      code_challenge_method: "S256",
    });
    const cookie = setCookie(response, SIGN_IN)!;
    for (const attribute of ["Max-Age=900", "Path=/", "HttpOnly", "Secure", "SameSite=Lax"]) {
      expect(cookie.split("; ")).toContain(attribute);
    }
  });

  test("makes a new parent, and keeps only a hash of the session", async () => {
    const { browser, rows, count, standIn } = app();
    const phone = browser();
    const response = await phone.signIn(ADA);

    expect(landed(response)).toBe("/?masuk=ok");
    cleared(response);
    const token = phone.jar.get(SESSION)!;
    const attributes = setCookie(response, SESSION)!.split("; ");
    for (const attribute of ["Max-Age=7776000", "Path=/", "HttpOnly", "Secure", "SameSite=Lax"]) {
      expect(attributes).toContain(attribute);
    }
    expect(rows("SELECT google_sub, email, consent_version FROM parents")).toEqual([
      { google_sub: ADA.sub, email: ADA.email, consent_version: null },
    ]);
    expect(rows("SELECT token_hash FROM sessions")).toEqual([{ token_hash: sha256(token) }]);
    expect(count("profiles")).toBe(0);
    // The addresses of Google are in the code.
    expect(standIn.urls).toEqual(["https://oauth2.googleapis.com/token"]);

    const me = await phone.me();
    expect(await me.json()).toEqual({ email: ADA.email, consentNeeded: true, profile: null });
  });

  test("answers /api/me with the profile and its stars", async () => {
    const { browser, db } = app();
    const phone = browser();
    await phone.signIn(ADA);
    db.sqlite.run("UPDATE parents SET consent_version = 1, consented_at = 1");
    db.sqlite.run(
      `INSERT INTO profiles (id, parent_id, player, created_at)
       SELECT '7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10', id, 'tala', 1 FROM parents`,
    );
    db.sqlite.run(
      `INSERT INTO progress VALUES ('7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10', '1-1', 3, 1, 1),
       ('7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10', '1-2', 2, 0, 1)`,
    );

    expect(await (await phone.me()).json()).toEqual({
      email: ADA.email,
      consentNeeded: false,
      profile: {
        id: "7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10",
        player: "tala",
        results: [
          { stageId: "1-1", stars: 3, gold: true },
          { stageId: "1-2", stars: 2, gold: false },
        ],
      },
    });
    db.sqlite.run("UPDATE parents SET consent_version = 0");
    expect(await (await phone.me()).json()).toMatchObject({ consentNeeded: true });
  });

  test("finds a returning parent by Google's ID, also with a new email, never by email", async () => {
    const { browser, rows } = app();
    await browser().signIn(ADA);
    const first = rows("SELECT id FROM parents");

    await browser().signIn({ sub: ADA.sub, email: "ada.king@example.org" });
    expect(rows("SELECT id FROM parents")).toEqual(first);
    expect(rows("SELECT email FROM parents")).toEqual([{ email: "ada.king@example.org" }]);

    await browser().signIn({ sub: BUDI.sub, email: "ada.king@example.org" });
    expect(rows("SELECT google_sub FROM parents ORDER BY google_sub")).toEqual([
      { google_sub: ADA.sub },
      { google_sub: BUDI.sub },
    ]);
  });

  test("refuses a wrong state, and a state cookie that is not one of ours", async () => {
    const { browser, count, standIn, logs } = app();
    const other = app({ env: { ...ENV, COOKIE_KEY: `other-${COOKIE_KEY}` } });
    const foreign = other.browser();
    await foreign.start();

    const attempts: Array<(jar: Map<string, string>) => void> = [
      () => {},
      (jar) => jar.delete(SIGN_IN),
      (jar) => jar.set(SIGN_IN, `${jar.get(SIGN_IN)}x`),
      (jar) => jar.set(SIGN_IN, "not.a-cookie"),
      (jar) => jar.set(SIGN_IN, foreign.jar.get(SIGN_IN)!),
    ];
    for (const [index, change] of attempts.entries()) {
      const phone = browser();
      const { location, state } = await phone.start();
      const code = standIn.consent(location, ADA);
      change(phone.jar);
      // The first has the right cookie and a wrong state, the others the other way round.
      const response = await phone.callback({ code, state: index === 0 ? `${state}x` : state });
      expect(landed(response)).toBe("/?masuk=coba-lagi");
      cleared(response);
      expect(phone.jar.size).toBe(0);
    }
    expect(standIn.forms).toEqual([]);
    expect([count("parents"), count("sessions")]).toEqual([0, 0]);
    expect(logs.lines.join()).toContain("BadState");
  });

  test("refuses a state cookie after 15 minutes", async () => {
    const { browser, standIn } = app();
    setSystemTime(NOW);
    const phone = browser();
    const { location, state } = await phone.start();
    const code = standIn.consent(location, ADA);
    setSystemTime(NOW + 15 * 60 * 1000);
    expect(landed(await phone.callback({ code, state }))).toBe("/?masuk=coba-lagi");
    expect(standIn.forms).toEqual([]);
  });

  test("goes back to the game when the parent cancels, and changes nothing", async () => {
    const { browser, count, standIn } = app();
    for (const [query, result] of [
      [{ error: "access_denied" }, "batal"],
      [{ error: "server_error" }, "coba-lagi"],
      [{}, "coba-lagi"],
    ] as const) {
      const phone = browser();
      const { state } = await phone.start();
      const response = await phone.callback({ ...query, state });
      expect(landed(response)).toBe(`/?masuk=${result}`);
      cleared(response);
      expect(phone.jar.size).toBe(0);
    }
    expect(standIn.forms).toEqual([]);
    expect([count("parents"), count("sessions")]).toEqual([0, 0]);
  });

  test("takes a callback once", async () => {
    const { browser, rows, standIn } = app();
    const phone = browser();
    const { location, state } = await phone.start();
    const code = standIn.consent(location, ADA);
    const before = phone.jar.get(SIGN_IN)!;
    await phone.callback({ code, state });
    const sessions = rows("SELECT * FROM sessions");

    // The same address again, as a reload would send it.
    expect(landed(await phone.callback({ code, state }))).toBe("/?masuk=coba-lagi");
    // And by someone who copied the cookie too: Google takes the code once.
    const thief = browser();
    thief.jar.set(SIGN_IN, before);
    expect(landed(await thief.callback({ code, state }))).toBe("/?masuk=coba-lagi");
    expect(thief.jar.size).toBe(0);
    expect(rows("SELECT * FROM sessions")).toEqual(sessions);
  });

  test("never moves a browser's session to another parent", async () => {
    const { browser, rows, count } = app();
    const phone = browser();
    await phone.signIn(ADA);
    const before = rows("SELECT * FROM sessions");
    const cookie = phone.jar.get(SESSION);

    const response = await phone.signIn(BUDI);
    expect(landed(response)).toBe("/?masuk=akun-lain");
    expect(setCookie(response, SESSION)).toBeUndefined();
    expect(phone.jar.get(SESSION)).toBe(cookie);
    expect(rows("SELECT * FROM sessions")).toEqual(before);
    expect(count("parents")).toBe(1);

    // After signing out, another parent may.
    await phone.signOut();
    expect(landed(await phone.signIn(BUDI))).toBe("/?masuk=ok");
    expect(await (await phone.me()).json()).toMatchObject({ email: BUDI.email });
  });

  test("keeps the session of a sign-in that started before another parent signed in", async () => {
    const { browser, standIn } = app();
    const phone = browser();
    // One tab is on Google's page, for Budi. Another signs Ada in meanwhile.
    const first = await phone.start();
    const code = standIn.consent(first.location, BUDI);
    await phone.signIn(ADA);
    expect(landed(await phone.callback({ code, state: first.state }))).toBe("/?masuk=coba-lagi");
    expect(await (await phone.me()).json()).toMatchObject({ email: ADA.email });

    // The second tab's start replaces the first tab's cookie.
    const tab1 = await phone.start();
    const code1 = standIn.consent(tab1.location, BUDI);
    const tab2 = await phone.start();
    const code2 = standIn.consent(tab2.location, BUDI);
    expect(landed(await phone.callback({ code: code1, state: tab1.state }))).toBe(
      "/?masuk=coba-lagi",
    );
    expect(landed(await phone.callback({ code: code2, state: tab2.state }))).toBe(
      "/?masuk=coba-lagi",
    );
    expect(await (await phone.me()).json()).toMatchObject({ email: ADA.email });
  });

  test("replaces the session when the same parent signs in again", async () => {
    const { browser, rows } = app();
    const phone = browser();
    await phone.signIn(ADA);
    const old = phone.jar.get(SESSION)!;
    await phone.signIn(ADA);
    expect(rows("SELECT token_hash FROM sessions")).toEqual([
      { token_hash: sha256(phone.jar.get(SESSION)!) },
    ]);
    expect(phone.jar.get(SESSION)).not.toBe(old);
  });

  test("uses its own address for Google when APP_ORIGIN is not set", async () => {
    const { APP_ORIGIN: _, ...env } = ENV;
    const { location } = await app({ env }).browser().start();
    expect(new URL(location).searchParams.get("redirect_uri")).toBe(`${HOME}/auth/google/callback`);
    const first = app({ env: { ...ENV, APP_ORIGIN: "https://first.test,https://second.test" } });
    expect(new URL((await first.browser().start()).location).searchParams.get("redirect_uri")).toBe(
      "https://first.test/auth/google/callback",
    );
  });

  test("starts without Google's settings, and says so when someone tries", async () => {
    for (const name of ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "COOKIE_KEY"]) {
      for (const env of [
        { ...ENV, [name]: "" },
        Object.fromEntries(Object.entries(ENV).filter(([key]) => key !== name)),
      ]) {
        const { browser, logs } = app({ env });
        const phone = browser();
        const { response } = await phone.start();
        expect(landed(response)).toBe("/?masuk=coba-lagi");
        expect(logs.lines.join()).toContain("GoogleNotSetUp");
        expect(landed(await phone.callback({ code: "made-up", state: "made-up-state" }))).toBe(
          "/?masuk=coba-lagi",
        );
      }
    }
  });
});

describe("when Google does not answer well", () => {
  const down = { status: 500 };
  const refused = { status: 400, body: { error: "invalid_grant" } };

  const attempt = async (...answers: ReturnType<typeof serve>["standIn"]["next"]) => {
    const made = app();
    made.standIn.next.push(...answers);
    const response = await made.browser().signIn(ADA);
    return {
      result: landed(response),
      asked: made.standIn.forms.length,
      parents: made.count("parents"),
      logs: made.logs.lines.join(),
    };
  };

  test("retries a 5xx twice", async () => {
    expect(await attempt(down)).toMatchObject({ result: "/?masuk=ok", asked: 2 });
    expect(await attempt(down, down)).toMatchObject({ result: "/?masuk=ok", asked: 3 });
    const gaveUp = await attempt(down, down, down);
    expect(gaveUp).toMatchObject({ result: "/?masuk=coba-lagi", asked: 3, parents: 0 });
    expect(gaveUp.logs).toContain("Unreachable");
  });

  test("does not retry a refusal, and a later one does not hide the first failure", async () => {
    const once = await attempt(refused);
    expect(once).toMatchObject({ result: "/?masuk=coba-lagi", asked: 1, parents: 0 });
    expect(once.logs).toContain("Refused");

    // The first request used up the code, so the next one is refused.
    const hidden = await attempt(down, refused);
    expect(hidden).toMatchObject({ result: "/?masuk=coba-lagi", asked: 2, parents: 0 });
    expect(hidden.logs).toContain("Unreachable");
    expect(hidden.logs).not.toContain("Refused");
  });

  test("retries a lost connection", async () => {
    let asked = 0;
    const { browser, logs } = app({
      env: ENV,
      google: layerGoogleAuth(config().google).pipe(
        Layer.provide(FetchHttpClient.layer),
        Layer.provide(
          Layer.succeed(
            FetchHttpClient.Fetch,
            Object.assign(
              () => {
                asked += 1;
                return Promise.reject(new TypeError("connection lost"));
              },
              { preconnect: fetch.preconnect },
            ),
          ),
        ),
      ),
    });
    const phone = browser();
    const { state } = await phone.start();
    expect(landed(await phone.callback({ code: "made-up-code", state }))).toBe("/?masuk=coba-lagi");
    expect(asked).toBe(3);
    expect(logs.lines.join()).toContain("Unreachable");
  });

  test("refuses an ID token that is not for this sign-in", async () => {
    for (const claims of [
      { iss: "https://accounts.example.com" },
      { aud: "another-app.apps.googleusercontent.com" },
      { exp: 1 },
      { nonce: "another-nonce" },
      { sub: "" },
      { email: undefined },
    ]) {
      const { browser, count, standIn, logs } = app();
      standIn.tamper(claims);
      expect(landed(await browser().signIn(ADA))).toBe("/?masuk=coba-lagi");
      expect([count("parents"), count("sessions")]).toEqual([0, 0]);
      expect(logs.lines.join()).toContain("BadAnswer");
    }
    const bodies: Array<Schema.Json> = [
      { id_token: "no-parts" },
      { id_token: idToken({}) },
      { error: "x" },
      7,
    ];
    for (const body of bodies) {
      const { browser, count, standIn } = app();
      standIn.next.push({ status: 200, body });
      expect(landed(await browser().signIn(ADA))).toBe("/?masuk=coba-lagi");
      expect(count("parents")).toBe(0);
    }
  });

  test("keeps a defect's message out of the logs", async () => {
    const { browser, logs, secrets } = app({
      google: Layer.succeed(GoogleAuth, {
        authorizeUrl: ({ state }) => Effect.succeed(`https://accounts.google.com/?state=${state}`),
        identity: ({ code }) => Effect.die(new Error(`broke on ${code} for ${ADA.email}`)),
      }),
    });
    secrets.add(ADA.email);
    const phone = browser();
    const { state } = await phone.start();
    const response = await phone.callback({ code: "made-up-code-defect", state });
    expect(landed(response)).toBe("/?masuk=coba-lagi");
    cleared(response);
    expect(logs.lines.join()).toContain("SignInDefect");
    // The request logger ran, and wrote the path without the code and the state.
    expect(logs.lines.join()).toContain('"http.url":"/auth/google/callback"');
  });

  test("keeps a bad row's values out of the logs", async () => {
    const { browser, db, logs } = app();
    const phone = browser();
    await phone.signIn(ADA);
    db.sqlite.run(
      "INSERT INTO profiles (id, parent_id, created_at) SELECT 'not-an-id', id, 1 FROM parents",
    );
    expect((await phone.me()).status).toBe(500);
    expect(logs.lines.join()).toContain("BadAccountRow");
  });
});

describe("a session", () => {
  test("slides at most once a day, sends the cookie again, and ends after 90 days", async () => {
    const { browser, rows } = app();
    const expires = () => rows("SELECT expires_at FROM sessions")[0]?.expires_at;
    setSystemTime(NOW);
    const phone = browser();
    await phone.signIn(ADA);
    const token = phone.jar.get(SESSION)!;
    expect(expires()).toBe(NOW + 90 * DAY);

    setSystemTime(NOW + DAY - 1);
    expect(setCookie(await phone.me(), SESSION)).toBeUndefined();
    expect(expires()).toBe(NOW + 90 * DAY);

    setSystemTime(NOW + DAY);
    const slid = await phone.me();
    expect(setCookie(slid, SESSION)).toStartWith(`${SESSION}=${token}; Max-Age=7776000;`);
    expect(expires()).toBe(NOW + 91 * DAY);
    expect(setCookie(await phone.me(), SESSION)).toBeUndefined();

    setSystemTime(NOW + 91 * DAY - 1);
    expect((await phone.me()).status).toBe(200);

    setSystemTime(NOW + 181 * DAY);
    const old = await phone.me();
    expect(old.status).toBe(401);
    expect(await old.text()).toBe('{"_tag":"SignedOutError"}');
    // It ended, so another parent may sign in here.
    expect(landed(await phone.signIn(BUDI))).toBe("/?masuk=ok");
  });

  test("is over after sign-out, which answers the same without one", async () => {
    const { browser, count } = app();
    const phone = browser();
    await phone.signIn(ADA);
    const copy = phone.jar.get(SESSION)!;

    const out = await phone.signOut();
    expect(out.status).toBe(204);
    expect(setCookie(out, SESSION)).toContain(`${SESSION}=; Max-Age=0; Path=/;`);
    expect(count("sessions")).toBe(0);
    expect((await phone.signOut()).status).toBe(204);
    expect((await browser().signOut()).status).toBe(204);

    phone.jar.set(SESSION, copy);
    expect((await phone.me()).status).toBe(401);
  });

  test("answers 503, never signed out, when D1 does not answer", async () => {
    const { browser, db, count } = app();
    const phone = browser();
    await phone.signIn(ADA);

    db.failNext(2);
    expect((await phone.me()).status).toBe(200);
    db.failNext(3);
    const me = await phone.me();
    expect(me.status).toBe(503);
    expect(await me.text()).toBe('{"_tag":"ServiceUnavailableError"}');

    db.failNext(3);
    const out = await phone.signOut();
    expect(out.status).toBe(503);
    expect(setCookie(out, SESSION)).toBeUndefined();
    expect(count("sessions")).toBe(1);
  });

  test("is still checked when D1 does not answer during a sign-in", async () => {
    const { browser, db, rows, standIn } = app();
    const phone = browser();
    await phone.signIn(ADA);
    const before = rows("SELECT * FROM sessions");

    const signInAsBudi = async (failures: number) => {
      const { location, state } = await phone.start();
      const code = standIn.consent(location, BUDI);
      db.failNext(failures);
      return landed(await phone.callback({ code, state }));
    };
    expect(await signInAsBudi(2)).toBe("/?masuk=akun-lain");
    expect(await signInAsBudi(3)).toBe("/?masuk=coba-lagi");
    expect(rows("SELECT * FROM sessions")).toEqual(before);

    await phone.signOut();
    expect(await signInAsBudi(2)).toBe("/?masuk=ok");
  });
});

test("counts tries to sign in for each address, and sends a refused one back to the game", async () => {
  const { browser, keys, standIn } = app({ refuse: true });
  const phone = browser();
  const headers = { "cf-connecting-ip": "203.0.113.7" };
  const start = await phone.send("GET", "/auth/google/start", { headers });
  const callback = await phone.send("GET", "/auth/google/callback?code=c0&state=s0", { headers });
  for (const response of [start, callback]) {
    expect(response.status).toBe(302);
    expect(landed(response)).toBe("/?masuk=coba-lagi");
  }
  cleared(callback);
  expect(keys).toEqual(["start:203.0.113.7", "callback:203.0.113.7"]);
  expect(standIn.forms).toEqual([]);
});

describe("POST /auth/dev", () => {
  const local = { ...ENV, ALCHEMY_DEV: "true", DEV_AUTH: "true" };
  const signIn = (phone: ReturnType<ReturnType<typeof serve>["browser"]>, name: string) =>
    phone.send("POST", "/auth/dev", { body: { name } });

  test("signs in under alchemy dev, with the same rules and no limit", async () => {
    const { browser, rows, keys } = app({ env: local, refuse: true });
    const phone = browser();
    expect((await signIn(phone, "ibu")).status).toBe(204);
    expect(rows("SELECT google_sub, email FROM parents")).toEqual([
      { google_sub: "dev:ibu", email: "ibu@dev.test" },
    ]);
    expect(await (await phone.me()).json()).toMatchObject({ email: "ibu@dev.test" });

    const other = await signIn(phone, "ayah");
    expect(other.status).toBe(409);
    expect(await other.text()).toBe('{"_tag":"OtherParentError"}');
    expect(rows("SELECT google_sub FROM parents")).toHaveLength(1);
    await phone.signOut();
    expect((await signIn(phone, "ayah")).status).toBe(204);
    expect((await signIn(browser(), "")).status).toBe(400);
    expect(keys).toEqual([]);
  });

  test("is not on a deployed Worker, even with DEV_AUTH=true", async () => {
    // What a deployed Worker has when `.env` of local work was used for the deploy.
    const deployed = { ...ENV, DEV_AUTH: "true", SESSION_COOKIE_SECURE: "false" };
    // On production, not even with ALCHEMY_DEV set too.
    for (const options of [
      { env: deployed },
      { env: { ...ENV, ALCHEMY_DEV: "true" } },
      { env: local, stage: "prod" },
    ]) {
      const { browser, count } = app(options);
      expect((await signIn(browser(), "ibu")).status).toBe(404);
      expect(count("parents")).toBe(0);
    }
    // And its cookies stay Secure.
    const phone = app({ env: deployed }).browser();
    const { response } = await phone.start();
    expect(setCookie(response, SIGN_IN)!.split("; ")).toContain("Secure");
    const { browser } = app({ env: deployed });
    const signedIn = await browser().signIn(ADA);
    expect(setCookie(signedIn, SESSION)!.split("; ")).toContain("Secure");
  });

  test("uses cookies without Secure over http in local dev", async () => {
    const { browser } = app({ env: { ...local, SESSION_COOKIE_SECURE: "false" } });
    const phone = browser();
    const response = await signIn(phone, "ibu");
    const cookie = setCookie(response, "laris_session")!.split("; ");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).not.toContain("Secure");
    expect((await phone.me()).status).toBe(200);
  });
});
