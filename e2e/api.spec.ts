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
