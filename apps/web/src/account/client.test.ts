import { ServiceUnavailableError, SignedOutError } from "@laris/protocol/errors";
import { afterEach, expect, test } from "bun:test";
import { createApi } from "./client";

const servers: Array<ReturnType<typeof Bun.serve>> = [];
afterEach(() => Promise.all(servers.splice(0).map((server) => server.stop(true))));

const serve = (answer: () => Response | Promise<Response>) => {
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

test("no server, and no answer in time, are a lost connection", async () => {
  // Nothing listens on port 1.
  const nowhere = createApi("http://localhost:1");
  expect(await nowhere.me()).toEqual({ show: "offline" });
  expect(await nowhere.signOut()).toBe("offline");

  const { promise, resolve } = Promise.withResolvers<Response>();
  const hung = createApi(
    serve(() => promise),
    "100 millis",
  );
  expect(await hung.me()).toEqual({ show: "offline" });
  resolve(new Response());
});
