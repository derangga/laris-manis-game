// PUT /api/profiles/:id/progress: what may reach the database, and that a result never gets lower.
import { CONSENT_VERSION } from "@laris/protocol/api";
import { afterEach, describe, expect, test } from "bun:test";
import type * as Schema from "effect/Schema";
import { serve } from "../test/app";

const closers: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(closers.splice(0).map((close) => close()));
});

const ELSEWHERE = "0f6a1d34-90c1-4f55-8a0b-6a7d2f3e4c21";
const result = (stageId: string, stars: number, gold = false) => ({ stageId, stars, gold });

async function family({ agree = true } = {}) {
  const app = serve();
  closers.push(app.close);
  const join = async (sub: string, accept = agree) => {
    const browser = app.browser();
    await browser.signIn({ sub, email: `${sub}@contoh.test` });
    const answer = accept
      ? await browser.send("POST", "/api/consent", { body: { version: CONSENT_VERSION } })
      : undefined;
    const { id } = answer ? ((await answer.json()) as { id: string }) : { id: ELSEWHERE };
    const put = (body: Schema.Json, profileId = id) =>
      browser.send("PUT", `/api/profiles/${profileId}/progress`, { body });
    return { browser, id, put };
  };
  const stored = () => ({
    players: app.rows("SELECT id, player FROM profiles ORDER BY id"),
    progress: app.rows("SELECT * FROM progress ORDER BY profile_id, stage_id"),
  });
  return { app, join, stored, ...(await join("budi")) };
}

describe("saving", () => {
  test("keeps the results and the choice, and answers with all of them", async () => {
    const { put, id, stored } = await family();
    const first = await put({ results: [result("2-1", 2)], player: "tala" });
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ player: "tala", results: [result("2-1", 2)] });

    // A choice that is left out stays.
    expect(await (await put({ results: [result("1-1", 3, true)] })).json()).toEqual({
      player: "tala",
      results: [result("1-1", 3, true), result("2-1", 2)],
    });
    expect(stored().players).toEqual([{ id, player: "tala" }]);
    expect(await (await put({ results: [], player: "bimo" })).json()).toMatchObject({
      player: "bimo",
    });
  });

  test("with nothing to send answers with what is stored", async () => {
    const { put } = await family();
    expect(await (await put({ results: [] })).json()).toEqual({ player: null, results: [] });
  });

  test("never lowers a result, and moves the time only for a better one", async () => {
    const { app, put } = await family();
    await put({ results: [result("1-1", 3, true), result("1-2", 1)] });
    app.db.sqlite.run("UPDATE progress SET updated_at = 5");

    const lower = await put({ results: [result("1-1", 1), result("1-2", 1)] });
    expect(await lower.json()).toMatchObject({
      results: [result("1-1", 3, true), result("1-2", 1)],
    });
    expect(app.rows("SELECT updated_at FROM progress")).toEqual([
      { updated_at: 5 },
      { updated_at: 5 },
    ]);

    await put({ results: [result("1-2", 3)] });
    expect(
      app.rows("SELECT stars, gold, updated_at > 5 AS moved FROM progress ORDER BY stage_id"),
    ).toEqual([
      { stars: 3, gold: 1, moved: 0 },
      { stars: 3, gold: 0, moved: 1 },
    ]);
  });

  test("keeps the best of a stage that is sent twice, in either order", async () => {
    const { put } = await family();
    const twice = [result("1-1", 1), result("1-1", 3, true)];
    const again = [result("1-2", 3, true), result("1-2", 2)];
    expect(await (await put({ results: [...twice, ...again] })).json()).toMatchObject({
      results: [result("1-1", 3, true), result("1-2", 3, true)],
    });
  });

  test("ends with the best, whatever order requests at once arrive in", async () => {
    const { put, stored } = await family();
    const answers = await Promise.all(
      [2, 3, 1].map((stars) => put({ results: [result("1-1", stars, stars === 3)] })),
    );
    expect(answers.map((answer) => answer.status)).toEqual([200, 200, 200]);
    expect(stored().progress).toMatchObject([{ stars: 3, gold: 1 }]);
  });

  test("refuses what is not a result, and stores nothing of the request", async () => {
    const { put, stored } = await family();
    const before = stored();
    const good = result("1-1", 3);
    const bad = [
      result("7-1", 3),
      result("toString", 3),
      result("__proto__", 3),
      result("1-2", 4),
      result("1-2", 0),
      result("1-2", 2.5),
      result("1-2", 2, true),
    ];
    const bodies: ReadonlyArray<Schema.Json> = [
      ...bad.map((one) => ({ results: [good, one], player: "tala" })),
      { results: [good], player: "oyen" },
      // More results than the game has stages.
      { results: Array.from({ length: 100 }, () => good) },
      {},
    ];
    for (const body of bodies) {
      expect([body, (await put(body)).status]).toEqual([body, 400]);
    }
    expect((await put({ results: [good] }, "x' OR 1=1")).status).toBe(400);
    expect(stored()).toEqual(before);
  });
});

describe("who may save", () => {
  const sent = { results: [result("1-1", 3)], player: "tala" };

  test("nobody who has not agreed", async () => {
    const { app, put, browser, stored } = await family({ agree: false });
    const response = await put(sent);
    expect(response.status).toBe(403);
    expect(await response.text()).toBe('{"_tag":"NoConsentError"}');
    expect(stored()).toEqual({ players: [], progress: [] });

    await browser.signOut();
    expect((await put(sent)).status).toBe(401);
    expect(app.count("progress")).toBe(0);
  });

  test("nobody who agreed only to an older text", async () => {
    const { app, put, stored } = await family();
    await put({ results: [result("1-1", 1)], player: "bimo" });
    app.db.sqlite.run("UPDATE parents SET consent_version = 0");
    const before = stored();

    expect((await put(sent)).status).toBe(403);
    expect(stored()).toEqual(before);
  });

  test("nobody whose consent changed between the session check and the write", async () => {
    for (const change of [
      "UPDATE parents SET consent_version = 0",
      "UPDATE parents SET consent_version = NULL, consented_at = NULL",
    ]) {
      const { app, put, stored } = await family();
      const before = stored();
      app.db.aroundNextBatch({ before: () => app.db.sqlite.run(change) });
      const response = await put(sent);
      expect(response.status).toBe(403);
      expect(await response.text()).toBe('{"_tag":"NoConsentError"}');
      expect(stored()).toEqual(before);
    }
  });

  test("never into the profile of another parent, and it is not read either", async () => {
    const { join, put, id, stored } = await family();
    const sari = await join("sari");
    await sari.put({ results: [result("1-1", 1)], player: "bimo" });
    const before = stored();

    for (const body of [sent, { results: [] }]) {
      const response = await put(body, sari.id);
      expect(response.status).toBe(403);
      expect(await response.text()).toBe(`{"_tag":"NotYourProfileError","profileId":"${sari.id}"}`);
    }
    expect(stored()).toEqual(before);
    expect(await (await put({ results: [] }, id)).json()).toEqual({ player: null, results: [] });
  });

  test("a deleted profile saves nothing, also when it goes just before the write", async () => {
    const { app, put, stored } = await family();
    app.db.aroundNextBatch({ before: () => app.db.sqlite.run("DELETE FROM profiles") });
    expect((await put(sent)).status).toBe(403);
    const again = await put(sent);
    expect(await again.text()).toContain("NotYourProfileError");
    expect(stored()).toEqual({ players: [], progress: [] });
  });

  // One batch, as PutWrites in specs/Account.tla: "not yours" never comes after a write.
  test("an account deleted right after the write still gets the answer of the write", async () => {
    const { app, put } = await family();
    app.db.aroundNextBatch({ after: () => app.db.sqlite.run("DELETE FROM parents") });
    const response = await put(sent);
    expect(await response.json()).toEqual(sent);
    expect(app.count("progress")).toBe(0);
  });
});

describe("when D1 does not answer", () => {
  const sent = { results: [result("1-1", 3)] };

  test("tries the write twice more, then answers 503 with nothing stored", async () => {
    const { app, put } = await family();
    app.db.aroundNextBatch({ before: () => app.db.failNext(3) });
    expect((await put(sent)).status).toBe(503);
    expect(app.count("progress")).toBe(0);

    app.db.aroundNextBatch({ before: () => app.db.failNext(2) });
    expect((await put(sent)).status).toBe(200);
  });

  // D1 may commit a batch and still report a failure.
  const lost = () => {
    throw new Error("The answer of D1 is lost");
  };

  test("written but reported as failed: 503, and sending again is safe", async () => {
    const { app, put } = await family();
    app.db.aroundNextBatch({
      after: () => {
        app.db.failNext(2);
        lost();
      },
    });
    expect((await put(sent)).status).toBe(503);
    expect(app.count("progress")).toBe(1);
    expect(await (await put(sent)).json()).toEqual({ player: null, results: sent.results });

    app.db.aroundNextBatch({ after: lost });
    expect((await put(sent)).status).toBe(200);
  });

  test("never refused after a try that may have written", async () => {
    for (const change of ["DELETE FROM parents", "UPDATE parents SET consent_version = 0"]) {
      const { app, put } = await family();
      app.db.aroundNextBatch({
        after: () => {
          app.db.sqlite.run(change);
          lost();
        },
      });
      expect((await put(sent)).status).toBe(503);
    }
  });
});
