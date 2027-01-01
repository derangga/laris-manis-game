import { CONSENT_VERSION } from "@laris/protocol/api";
import { afterEach, describe, expect, test } from "bun:test";
import { serve } from "../test/app";

const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(closers.splice(0).map((close) => close()));
});

const BUDI = { sub: "1", email: "budi@contoh.test" };
const SARI = { sub: "2", email: "sari@contoh.test" };

async function parent(person = BUDI) {
  const app = serve();
  closers.push(app.close);
  const browser = app.browser();
  await browser.signIn(person);
  const accept = (version: number = CONSENT_VERSION) =>
    browser.send("POST", "/api/consent", { body: { version } });
  const decline = () => browser.send("DELETE", "/api/consent");
  const consent = () => app.rows("SELECT consent_version, consented_at FROM parents");
  // As after a newer text: the parent agreed to the one before.
  const older = () => app.db.sqlite.run("UPDATE parents SET consent_version = 0, consented_at = 5");
  return { app, browser, accept, decline, consent, older };
}

const agreed = { consent_version: CONSENT_VERSION, consented_at: expect.any(Number) };

describe("agreeing", () => {
  test("saves the version and the time, and creates the profile", async () => {
    const { app, browser, accept, consent } = await parent();
    expect(consent()).toEqual([{ consent_version: null, consented_at: null }]);

    const response = await accept();
    expect(response.status).toBe(200);
    const [row] = app.rows("SELECT id, player FROM profiles");
    expect(await response.json()).toEqual({ id: row?.id, player: null, results: [] });
    expect(consent()).toEqual([agreed]);
    expect(await (await browser.me()).json()).toMatchObject({
      consentNeeded: false,
      profile: { id: row?.id },
    });
  });

  test("twice keeps the first time and the one profile", async () => {
    const { app, accept, consent } = await parent();
    const first = await (await accept()).json();
    app.db.sqlite.run("UPDATE parents SET consented_at = 5");
    expect(await (await accept()).json()).toEqual(first);
    expect(consent()).toEqual([{ consent_version: CONSENT_VERSION, consented_at: 5 }]);
    expect(app.count("profiles")).toBe(1);
  });

  test("two requests at once make one profile", async () => {
    const { app, accept } = await parent();
    const [one, two] = await Promise.all([accept(), accept()]);
    expect([one.status, two.status]).toEqual([200, 200]);
    expect(await one.json()).toEqual(await two.json());
    expect(app.count("profiles")).toBe(1);
  });

  test("only to the current version", async () => {
    const { app, accept, consent } = await parent();
    for (const version of [CONSENT_VERSION - 1, CONSENT_VERSION + 1]) {
      const response = await accept(version);
      expect(response.status).toBe(409);
      expect(await response.text()).toBe(
        `{"_tag":"ConsentVersionError","currentVersion":${CONSENT_VERSION}}`,
      );
    }
    expect(consent()).toEqual([{ consent_version: null, consented_at: null }]);
    expect(app.count("profiles")).toBe(0);
  });

  test("to a newer text keeps the profile and its stars, with the new time", async () => {
    const { app, accept, consent, older } = await parent();
    const { id } = (await (await accept()).json()) as { id: string };
    app.db.sqlite.run(`INSERT INTO progress VALUES ('${id}', '1-1', 2, 0, 5)`);
    older();

    expect(await (await accept()).json()).toEqual({
      id,
      player: null,
      results: [{ stageId: "1-1", stars: 2, gold: false }],
    });
    expect(consent()).toEqual([agreed]);
    expect(consent()).not.toEqual([{ consent_version: CONSENT_VERSION, consented_at: 5 }]);
  });

  test("needs a session", async () => {
    const { app, browser, accept, decline } = await parent();
    await browser.signOut();
    expect((await accept()).status).toBe(401);
    expect((await decline()).status).toBe(401);
    expect(app.count("parents")).toBe(1);
    expect(app.count("profiles")).toBe(0);
  });

  test("tries a failed batch twice more, then answers 503 and stores nothing", async () => {
    const { app, accept, consent } = await parent();
    app.db.aroundNextBatch({ before: () => app.db.failNext(3) });
    expect((await accept()).status).toBe(503);
    expect(consent()).toEqual([{ consent_version: null, consented_at: null }]);
    expect(app.count("profiles")).toBe(0);

    app.db.aroundNextBatch({ before: () => app.db.failNext(2) });
    expect((await accept()).status).toBe(200);
    expect(app.count("profiles")).toBe(1);
  });

  test("when D1 stops answering after the batch: 503, and again gives the same profile", async () => {
    const { app, accept } = await parent();
    app.db.aroundNextBatch({ after: () => app.db.failNext(3) });
    expect((await accept()).status).toBe(503);
    const [row] = app.rows("SELECT id FROM profiles");
    expect(await (await accept()).json()).toMatchObject({ id: row?.id });
  });
});

describe("Tidak setuju", () => {
  test("by a parent who never agreed deletes the parent with every session", async () => {
    const { app, browser, decline } = await parent();
    const other = app.browser();
    await other.signIn(BUDI);
    expect(app.count("sessions")).toBe(2);

    const response = await decline();
    expect(response.status).toBe(204);
    expect(browser.jar.size).toBe(0);
    expect([app.count("parents"), app.count("sessions"), app.count("profiles")]).toEqual([0, 0, 0]);
    expect((await other.me()).status).toBe(401);
    expect((await decline()).status).toBe(401);
  });

  test("leaves every other parent", async () => {
    const { app, decline } = await parent();
    await app.browser().signIn(SARI);
    await decline();
    expect(app.rows("SELECT email FROM parents")).toEqual([{ email: SARI.email }]);
    expect(app.count("sessions")).toBe(1);
  });

  // One tap by a child must never delete stars.
  test("by a parent who agreed only signs this browser out", async () => {
    for (const newerText of [true, false]) {
      const { app, browser, accept, decline, older } = await parent();
      const other = app.browser();
      await other.signIn(BUDI);
      const { id } = (await (await accept()).json()) as { id: string };
      app.db.sqlite.run(`INSERT INTO progress VALUES ('${id}', '1-1', 2, 0, 5)`);
      if (newerText) {
        older();
      }

      expect((await decline()).status).toBe(204);
      expect(browser.jar.size).toBe(0);
      expect([app.count("parents"), app.count("profiles"), app.count("progress")]).toEqual([
        1, 1, 1,
      ]);
      expect(app.count("sessions")).toBe(1);
      expect((await other.me()).status).toBe(200);
    }
  });

  // The session's end moves with this request, which would send its cookie again.
  test("clears the cookie also when the session was due to move", async () => {
    const { app, browser, decline } = await parent();
    app.db.sqlite.run("UPDATE sessions SET expires_at = expires_at - 172800000");
    const response = await decline();
    expect(response.headers.getSetCookie()).toEqual([expect.stringContaining("Max-Age=0")]);
    expect(browser.jar.size).toBe(0);
  });

  test("answers 503 when D1 does not answer, and the parent stays signed in", async () => {
    const { app, browser, decline } = await parent();
    app.db.aroundNextBatch({ before: () => app.db.failNext(3) });
    expect((await decline()).status).toBe(503);
    expect([app.count("parents"), app.count("sessions"), browser.jar.size]).toEqual([1, 1, 1]);

    app.db.aroundNextBatch({ before: () => app.db.failNext(2) });
    expect((await decline()).status).toBe(204);
    expect(app.count("parents")).toBe(0);
  });
});
