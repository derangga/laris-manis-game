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
