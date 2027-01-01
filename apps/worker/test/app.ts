// The real router on SQLite in memory, a browser with a cookie jar, and every log that is written.
import { spyOn } from "bun:test";
import * as Cause from "effect/Cause";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Logger from "effect/Logger";
import * as References from "effect/References";
import * as HttpRouter from "effect/http/HttpRouter";
import { RateLimitedError } from "@laris/protocol/errors";
import { appConfig } from "../src/config";
import { layerGoogleAuth } from "../src/google";
import type { GoogleAuth } from "../src/google";
import { RateLimiter, SignInLimiter } from "../src/rate-limiter";
import { layerRoutes } from "../src/routes";
import { memoryDb } from "./db-sqlite";
import { CLIENT_ID, CLIENT_SECRET, googleStandIn } from "./google-stand-in";
import type { Person } from "./google-stand-in";

export const HOME = "https://game.test";
export const COOKIE_KEY = "made-up-cookie-key-of-more-than-32-bytes";

export const ENV = {
  APP_ORIGIN: HOME,
  GOOGLE_CLIENT_ID: CLIENT_ID,
  GOOGLE_CLIENT_SECRET: CLIENT_SECRET,
  COOKIE_KEY,
};

export const config = (env: Record<string, string> = ENV, stage = "test") =>
  Effect.runSync(appConfig(stage).parse(ConfigProvider.fromUnknown(env)));

// Every line from Effect's loggers at every level, and everything written to the console.
export function captureLogs() {
  const lines: Array<string> = [];
  const logger = Logger.make((options) => {
    lines.push(
      JSON.stringify({
        ...Logger.formatStructured.log(options),
        cause: Cause.pretty(options.cause),
      }),
    );
  });
  const consoles = (["log", "info", "warn", "error", "debug", "trace"] as const).map((method) =>
    spyOn(console, method).mockImplementation((...parts: Array<unknown>) => {
      lines.push(Bun.inspect(parts));
    }),
  );
  return {
    lines,
    layer: Layer.mergeAll(Logger.layer([logger]), Layer.succeed(References.MinimumLogLevel, "All")),
    restore: () => {
      for (const spy of consoles) {
        spy.mockRestore();
      }
    },
  };
}

export function serve(
  options: {
    env?: Record<string, string>;
    stage?: string;
    google?: Layer.Layer<GoogleAuth>;
    refuse?: boolean;
  } = {},
) {
  const db = memoryDb();
  // Each secret that a test has seen. None may be in a log.
  const secrets = new Set<string>([CLIENT_SECRET, COOKIE_KEY]);
  const standIn = googleStandIn({ seen: (secret) => secrets.add(secret) });
  const logs = captureLogs();
  const keys: Array<string> = [];
  const limiter = {
    check: (key: string) => {
      keys.push(key);
      return options.refuse ? Effect.fail(new RateLimitedError()) : Effect.void;
    },
  };
  const settings = config(options.env, options.stage);
  const web = HttpRouter.toWebHandler(
    layerRoutes(settings).pipe(
      Layer.provide([
        db.layer,
        Layer.succeed(RateLimiter, limiter),
        Layer.succeed(SignInLimiter, limiter),
        options.google ?? layerGoogleAuth(settings.google).pipe(Layer.provide(standIn.http)),
      ]),
      Layer.provideMerge(logs.layer),
    ),
    // With Effect's request logger, which writes each request's address.
    { disableLogger: false },
  );

  const count = (table: string) =>
    db.sqlite.query<{ n: number }, []>(`SELECT count(*) AS n FROM ${table}`).get()?.n;
  const rows = (sql: string) =>
    db.sqlite.query<Record<string, string | number | null>, []>(sql).all();

  // A browser: it keeps the cookies, and sends them with each request.
  const browser = () => {
    const jar = new Map<string, string>();
    const send = async (
      method: string,
      path: string,
      init: { headers?: Record<string, string>; body?: unknown } = {},
    ) => {
      const cookie = [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
      const response = await web.handler(
        new Request(new URL(path, HOME), {
          method,
          headers: {
            ...(method !== "GET" && { origin: HOME, "content-type": "application/json" }),
            ...(cookie !== "" && { cookie }),
            ...init.headers,
          },
          body: init.body === undefined ? null : JSON.stringify(init.body),
        }),
      );
      for (const line of response.headers.getSetCookie()) {
        const [pair = "", ...attributes] = line.split("; ");
        const at = pair.indexOf("=");
        const [name, value] = [pair.slice(0, at), pair.slice(at + 1)];
        if (attributes.includes("Max-Age=0")) {
          jar.delete(name);
        } else {
          jar.set(name, value);
          secrets.add(value);
        }
      }
      return response;
    };

    const start = async () => {
      const response = await send("GET", "/auth/google/start");
      const location = response.headers.get("location") ?? "";
      const asked = new URL(location, HOME).searchParams;
      for (const name of ["state", "nonce", "code_challenge"]) {
        const value = asked.get(name);
        if (value) {
          secrets.add(value);
        }
      }
      return { response, location, state: asked.get("state") ?? "" };
    };

    const callback = (query: Record<string, string>) => {
      for (const value of [query.code, query.state]) {
        if (value) {
          secrets.add(value);
        }
      }
      return send("GET", `/auth/google/callback?${new URLSearchParams(query)}`);
    };

    // The whole way: to Google, pick an account, and back.
    const signIn = async (person: Person) => {
      secrets.add(person.sub).add(person.email);
      const { location, state } = await start();
      const code = standIn.consent(location, person);
      return callback({ code, state });
    };

    return {
      jar,
      send,
      start,
      callback,
      signIn,
      me: () => send("GET", "/api/me"),
      signOut: () => send("POST", "/auth/signout"),
    };
  };

  // Fails when a log holds a secret, as it is or as it stands in an address.
  const leaks = () => {
    for (const verifier of standIn.forms.map((form) => form.code_verifier)) {
      if (verifier) {
        secrets.add(verifier);
      }
    }
    return [...secrets].flatMap((secret) =>
      logs.lines.filter(
        (line) => line.includes(secret) || line.includes(encodeURIComponent(secret)),
      ),
    );
  };

  const close = async () => {
    await web.dispose();
    await Effect.runPromise(standIn.stop());
    logs.restore();
  };

  return { db, standIn, logs, keys, secrets, count, rows, browser, leaks, close };
}

// Where an answer sends the browser.
export const landed = (response: Response) => response.headers.get("location");
