import { CONSENT_VERSION } from "@laris/protocol/api";
import {
  ConsentVersionError,
  NotYourProfileError,
  RateLimitedError,
  ServiceUnavailableError,
  SignedOutError,
  SignInTooOldError,
} from "@laris/protocol/errors";
import { ProfileId } from "@laris/protocol/ids";
import * as Schema from "effect/Schema";
import { afterEach, expect, test } from "bun:test";
import { createApi } from "./client";

const servers: Array<ReturnType<typeof Bun.serve>> = [];
afterEach(() => Promise.all(servers.splice(0).map((server) => server.stop(true))));

const serve = (answer: (request: Request) => Response | Promise<Response>) => {
  const server = Bun.serve({ port: 0, fetch: answer });
  servers.push(server);
  return server.url.origin;
};
// As the Worker sends them.
const signedOut = () => Response.json(new SignedOutError(), { status: 401 });
const unavailable = () => Response.json(new ServiceUnavailableError(), { status: 503 });
const empty = (status: number) => () => new Response(null, { status });

const PARENT = { email: "ibu@contoh.test", consentNeeded: false, profile: null };
const parent = () => Response.json(PARENT);

test("/api/me becomes what the card can show", async () => {
  const me = (answer: () => Response) => createApi(serve(answer)).me();
  expect(await me(parent)).toEqual({ show: "signedIn", account: PARENT });
  expect(await me(signedOut)).toEqual({ show: "signedOut" });
  // Never shown as signed out.
  expect(await me(unavailable)).toEqual({ show: "unavailable" });
  expect(await me(empty(500))).toEqual({ show: "unavailable" });
  expect(await me(empty(401))).toEqual({ show: "unavailable" });
  expect(await me(() => new Response("<html></html>"))).toEqual({ show: "unavailable" });
});

test("sign-out says what stopped it", async () => {
  const signOut = (answer: () => Response) => createApi(serve(answer)).signOut();
  expect(await signOut(empty(204))).toBeUndefined();
  expect(await signOut(unavailable)).toBe("unavailable");
  expect(await signOut(empty(403))).toBe("unavailable");
});

test("Setuju sends the version of this build, and says what came of it", async () => {
  const bodies: Array<string> = [];
  const agree = (answer: () => Response) =>
    createApi(
      serve(async (request) => {
        bodies.push(`${request.method} ${await request.text()}`);
        return answer();
      }),
    ).agree();
  const id = Schema.decodeSync(ProfileId)("7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10");
  const profile = { id, player: null, results: [] };

  expect(await agree(() => Response.json(profile))).toEqual({ show: "agreed", profile });
  expect(bodies).toEqual([`POST {"version":${CONSENT_VERSION}}`]);
  expect(await agree(signedOut)).toEqual({ show: "signedOut" });
  expect(
    await agree(() =>
      Response.json(new ConsentVersionError({ currentVersion: 2 }), { status: 409 }),
    ),
  ).toEqual({ show: "newer" });
  expect(await agree(unavailable)).toEqual({ show: "unavailable" });
});

test("Tidak setuju is done without a session too", async () => {
  const decline = (answer: () => Response) => createApi(serve(answer)).decline();
  expect(await decline(empty(204))).toBeUndefined();
  expect(await decline(signedOut)).toBeUndefined();
  expect(await decline(unavailable)).toBe("unavailable");
});

test("Hapus akun names the profile, and says deleted only for a 204", async () => {
  const requests: Array<string> = [];
  const remove = (answer: () => Response, id = GONE) =>
    createApi(
      serve((request) => {
        const { pathname, search } = new URL(request.url);
        requests.push(`${request.method} ${pathname}${search}`);
        return answer();
      }),
    ).remove(id);
  expect(await remove(empty(204))).toBe("deleted");
  expect(requests).toEqual([`DELETE /api/me?profileId=${GONE}`]);
  expect(await remove(signedOut)).toBe("signedOut");
  expect(await remove(() => Response.json(new SignInTooOldError(), { status: 403 }))).toBe(
    "tooOld",
  );
  const notYours = new NotYourProfileError({ profileId: Schema.decodeSync(ProfileId)(GONE) });
  expect(await remove(() => Response.json(notYours, { status: 403 }))).toBe("notYours");
  for (const other of [unavailable, empty(200), empty(403), empty(500)]) {
    expect(await remove(other)).toBe("unavailable");
  }
  // An intent that holds no ID of a profile sends nothing.
  expect(await remove(empty(204), "p")).toBe("unavailable");
  expect(requests).toHaveLength(8);
});

const GONE = "7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10";

test("a profile is deleted, or not, only when the server says so in so many words", async () => {
  const gone = (answer: () => Response, id = GONE) => createApi(serve(answer)).gone(id);
  expect(await gone(() => Response.json({ gone: true }))).toBe(true);
  expect(await gone(() => Response.json({ gone: false }))).toBe(false);
  for (const other of [
    () => Response.json({}),
    () => Response.json({ gone: "true" }),
    () => Response.json(new RateLimitedError(), { status: 429 }),
    signedOut,
    unavailable,
    empty(200),
    empty(204),
    empty(404),
    () => new Response("<html></html>"),
  ]) {
    expect(await gone(other)).toBeUndefined();
  }
  // A save that holds no ID of a profile.
  expect(await gone(() => Response.json({ gone: true }), "p")).toBeUndefined();
  expect(await createApi("http://localhost:1").gone(GONE)).toBeUndefined();
});

test("no server, and no answer in time, are a lost connection", async () => {
  // Nothing listens on port 1.
  const nowhere = createApi("http://localhost:1");
  expect(await nowhere.me()).toEqual({ show: "offline" });
  expect(await nowhere.signOut()).toBe("offline");
  expect(await nowhere.agree()).toEqual({ show: "offline" });
  expect(await nowhere.decline()).toBe("offline");
  expect(await nowhere.remove(GONE)).toBe("offline");

  const { promise, resolve } = Promise.withResolvers<Response>();
  const hung = createApi(
    serve(() => promise),
    "100 millis",
  );
  expect(await hung.me()).toEqual({ show: "offline" });
  resolve(new Response());
});
