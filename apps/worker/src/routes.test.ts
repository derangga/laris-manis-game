import { afterEach, expect, test } from "bun:test";
import { LarisApi } from "@laris/protocol/api";
import { RateLimitedError, ServiceUnavailableError } from "@laris/protocol/errors";
import { ProfileId } from "@laris/protocol/ids";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpApiClient from "effect/http-api/HttpApiClient";
import { config } from "../test/app";
import { memoryDb } from "../test/db-sqlite";
import { layerGoogleAuth } from "./google";
import { RateLimiter, SignInLimiter } from "./rate-limiter";
import { layerRoutes } from "./routes";

const HOME = "https://game.test";
const id = Schema.decodeSync(ProfileId);
const HERE = id("7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10");
const GONE = id("0f6a1d34-90c1-4f55-8a0b-6a7d2f3e4c21");

const disposals: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(disposals.splice(0).map((dispose) => dispose()));
});

// The real router, on SQLite in memory, with a limiter that always allows or always refuses.
function serve({ allow = true, appOrigins = [HOME] } = {}) {
  const db = memoryDb();
  db.sqlite.run(
    "INSERT INTO parents (id, google_sub, email, created_at) VALUES ('a', 's', 'e', 0)",
  );
  db.sqlite.run(`INSERT INTO profiles (id, parent_id, created_at) VALUES ('${HERE}', 'a', 0)`);
  const keys: Array<string> = [];
  const limiter = Layer.succeed(RateLimiter, {
    check: (key) => {
      keys.push(key);
      return allow ? Effect.void : Effect.fail(new RateLimitedError());
    },
  });
  const settings = { ...config({}), appOrigins };
  const web = HttpRouter.toWebHandler(
    layerRoutes(settings).pipe(
      Layer.provide([
        db.layer,
        limiter,
        Layer.succeed(SignInLimiter, { check: () => Effect.void }),
        layerGoogleAuth(settings.google).pipe(Layer.provide(FetchHttpClient.layer)),
      ]),
    ),
    { disableLogger: true },
  );
  disposals.push(web.dispose);

  const request = (
    method: string,
    path: string,
    headers: Record<string, string> = {},
    profileId: string = GONE,
  ) =>
    web.handler(
      new Request(`${HOME}${path}`, {
        method,
        headers: { "content-type": "application/json", ...headers },
        body: method === "GET" || method === "HEAD" ? null : JSON.stringify({ profileId }),
      }),
    );

  // The client that the contract gives, against that router.
  const gone = (profileId: ProfileId) =>
    Effect.gen(function* () {
      const client = yield* HttpApiClient.make(LarisApi, {
        baseUrl: HOME,
        transformClient: HttpClient.mapRequest(HttpClientRequest.setHeader("origin", HOME)),
      });
      return yield* client.profiles.gone({ payload: { profileId } });
    }).pipe(
      Effect.provide(FetchHttpClient.layer),
      Effect.provideService(
        FetchHttpClient.Fetch,
        Object.assign(
          (input: Request | URL | string, init?: RequestInit) =>
            web.handler(new Request(input, init)),
          { preconnect: fetch.preconnect },
        ),
      ),
    );

  return { db, keys, request, gone };
}

test("says whether a profile is gone, by reading the database", async () => {
  const { gone } = serve();
  expect(await Effect.runPromise(gone(HERE))).toEqual({ gone: false });
  expect(await Effect.runPromise(gone(GONE))).toEqual({ gone: true });
});

test("counts each address apart", async () => {
  const { keys, request } = serve();
  await request("POST", "/api/profiles/gone", { origin: HOME, "cf-connecting-ip": "203.0.113.7" });
  expect(keys).toEqual(["gone:203.0.113.7"]);
});

test("answers 429 when the limiter refuses", async () => {
  const { gone, request } = serve({ allow: false });
  const error = await Effect.runPromise(Effect.flip(gone(HERE)));
  expect(error).toBeInstanceOf(RateLimitedError);
  expect((await request("POST", "/api/profiles/gone", { origin: HOME })).status).toBe(429);
});

test("tries a failed query twice more, then answers 503 without the database's error", async () => {
  const { db, gone, request } = serve();
  db.failNext(2);
  expect(await Effect.runPromise(gone(HERE))).toEqual({ gone: false });

  db.failNext(3);
  expect(await Effect.runPromise(Effect.flip(gone(HERE)))).toBeInstanceOf(ServiceUnavailableError);

  db.failNext(3);
  const response = await request("POST", "/api/profiles/gone", { origin: HOME });
  expect(response.status).toBe(503);
  expect(await response.text()).toBe('{"_tag":"ServiceUnavailableError"}');
});

const refused: Array<Record<string, string>> = [
  {},
  { origin: "https://other.test" },
  { origin: "null" },
];

test("refuses a change from another origin, or from none, before any route", async () => {
  const { keys, request } = serve();
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
    // One route that is there, and two that are not there yet.
    for (const path of ["/api/profiles/gone", "/api/later", "/auth/signout"]) {
      for (const headers of refused) {
        expect((await request(method, path, headers)).status).toBe(403);
      }
    }
  }
  expect(keys).toEqual([]);
});

test("lets a read through without an origin", async () => {
  const { request } = serve();
  expect((await request("GET", "/api/later")).status).toBe(404);
  expect((await request("HEAD", "/api/later")).status).toBe(404);
});

test("without APP_ORIGIN, allows only its own address", async () => {
  const { request } = serve({ appOrigins: [] });
  expect((await request("POST", "/api/profiles/gone", { origin: HOME })).status).toBe(200);
  const other = await request("POST", "/api/profiles/gone", { origin: "https://other.test" });
  expect(other.status).toBe(403);
});

test("with APP_ORIGIN, its own address is not enough", async () => {
  const { request } = serve({ appOrigins: ["https://other.test"] });
  expect((await request("POST", "/api/profiles/gone", { origin: HOME })).status).toBe(403);
});

test("refuses the origin null, even when the list has it", async () => {
  const { request } = serve({ appOrigins: ["null"] });
  expect((await request("POST", "/api/profiles/gone", { origin: "null" })).status).toBe(403);
});

test("refuses a profile ID that is no ID", async () => {
  const { request } = serve();
  const response = await request("POST", "/api/profiles/gone", { origin: HOME }, "x' OR 1=1");
  expect(response.status).toBe(400);
});
