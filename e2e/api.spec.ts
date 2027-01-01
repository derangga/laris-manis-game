// The Worker behind the address of the game, as on Cloudflare.
import { expect, test } from "@playwright/test";

test("the API answers through the game's own address", async ({ page }) => {
  // A page of the game without the game. The browser adds the Origin itself.
  await page.goto("/privasi");
  const answer = await page.evaluate(async () => {
    const response = await fetch("/api/profiles/gone", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profileId: "7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10" }),
    });
    return [response.status, await response.text()];
  });
  expect(answer).toEqual([200, '{"gone":true}']);
});

test("no star reaches D1 before the parent agrees, and none gets lower", async ({ page }) => {
  await page.goto("/privasi");
  const answers = await page.evaluate(async () => {
    const send = async (method: string, path: string, body?: string) => {
      const response = await fetch(path, {
        method,
        headers: { "content-type": "application/json" },
        body: body ?? null,
      });
      return { status: response.status, text: await response.text() };
    };
    const name = `tester-${crypto.randomUUID().slice(0, 8)}`;
    const signIn = () => send("POST", "/auth/dev", JSON.stringify({ name }));
    const accept = (version: number) => send("POST", "/api/consent", JSON.stringify({ version }));
    const save = (id: string, stars?: number, player?: string) => {
      const results = stars ? [{ stageId: "1-1", stars, gold: false }] : [];
      return send("PUT", `/api/profiles/${id}/progress`, JSON.stringify({ results, player }));
    };
    const me = () => send("GET", "/api/me");

    await signIn();
    const early = await save(crypto.randomUUID(), 3, "tala");
    const before = await me();
    const wrong = await accept(2);
    const accepted = await accept(1);
    const again = await accept(1);
    const { id }: { id: string } = JSON.parse(accepted.text);
    await save(id, 2, "tala");
    const lower = await save(id, 1);
    const empty = await save(id);
    const other = await save(crypto.randomUUID(), 3);
    // One who agreed is only signed out, and finds the stars again.
    const declined = await send("DELETE", "/api/consent");
    const out = await me();
    await signIn();
    const after = await me();
    return { early, before, wrong, accepted, again, lower, empty, other, declined, out, after };
  });
  const results = [{ stageId: "1-1", stars: 2, gold: false }];
  const profile = JSON.parse(answers.accepted.text);
  expect(answers.early).toEqual({ status: 403, text: '{"_tag":"NoConsentError"}' });
  expect(JSON.parse(answers.before.text)).toMatchObject({ consentNeeded: true, profile: null });
  expect(answers.wrong).toEqual({
    status: 409,
    text: '{"_tag":"ConsentVersionError","currentVersion":1}',
  });
  expect(profile).toEqual({ id: expect.any(String), player: null, results: [] });
  expect(answers.again).toEqual(answers.accepted);
  expect(JSON.parse(answers.lower.text)).toEqual({ player: "tala", results });
  expect(JSON.parse(answers.empty.text)).toEqual({ player: "tala", results });
  expect(answers.other.text).toContain("NotYourProfileError");
  expect([answers.declined.status, answers.out.status]).toEqual([204, 401]);
  expect(JSON.parse(answers.after.text)).toMatchObject({
    consentNeeded: false,
    profile: { id: profile.id, player: "tala", results },
  });
});

test("signs in with the dev sign-in, and out again", async ({ page }) => {
  await page.goto("/privasi");
  const answers = await page.evaluate(async () => {
    const me = async () => {
      const response = await fetch("/api/me");
      return `${response.status} ${await response.text()}`;
    };
    const signIn = await fetch("/auth/dev", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: `tester-${crypto.randomUUID().slice(0, 8)}` }),
    });
    const signedIn = await me();
    // The page cannot read the session.
    const seen = document.cookie;
    const signOut = await fetch("/auth/signout", { method: "POST" });
    return { signIn: signIn.status, signedIn, seen, signOut: signOut.status, after: await me() };
  });
  expect(answers).toEqual({
    signIn: 204,
    signedIn: expect.stringMatching(
      /^200 \{"email":"tester-\w{8}@dev\.test","consentNeeded":true,"profile":null\}$/,
    ),
    seen: "",
    signOut: 204,
    after: '401 {"_tag":"SignedOutError"}',
  });
});

test("DELETE /api/me takes the account and ends the session", async ({ page }) => {
  await page.goto("/privasi");
  const answers = await page.evaluate(async () => {
    const send = async (method: string, path: string, body?: string) => {
      const response = await fetch(path, {
        method,
        headers: { "content-type": "application/json" },
        body: body ?? null,
      });
      return { status: response.status, text: await response.text() };
    };
    const name = `tester-${crypto.randomUUID().slice(0, 8)}`;
    const signIn = () => send("POST", "/auth/dev", JSON.stringify({ name }));
    await signIn();
    const profile = await send("POST", "/api/consent", JSON.stringify({ version: 1 }));
    const { id }: { id: string } = JSON.parse(profile.text);
    const remove = (profileId: string) => send("DELETE", `/api/me?profileId=${profileId}`);
    const unnamed = await send("DELETE", "/api/me");
    const other = await remove(crypto.randomUUID());
    const removed = await remove(id);
    const out = await send("GET", "/api/me");
    const again = await remove(id);
    const gone = await send("POST", "/api/profiles/gone", JSON.stringify({ profileId: id }));
    await signIn();
    const after = await send("GET", "/api/me");
    return { unnamed, other, removed, out, again, gone, after };
  });
  expect([answers.unnamed.status, answers.other.status]).toEqual([400, 403]);
  expect(answers.removed.status).toBe(204);
  expect([answers.out.status, answers.again.status]).toEqual([401, 401]);
  expect(answers.gone).toEqual({ status: 200, text: '{"gone":true}' });
  expect(JSON.parse(answers.after.text)).toMatchObject({ consentNeeded: true, profile: null });
});
