// The service worker keeps the game, and the village with it.
import { expect, test } from "@playwright/test";
import { newPlayer, serveCustomer, tapWhenReady } from "./play";

test("after one look at the title, World 1 plays in 3D without internet", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  await page.goto("/");
  await expect(page.locator(".village canvas")).toBeVisible();
  // The first visit has no service worker yet when the title asks for the model.
  await expect
    .poll(() =>
      page.evaluate(async () => {
        const names = await caches.keys();
        const kept = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
        return kept.flat().some(({ url }) => url.endsWith(".glb"));
      }),
    )
    .toBe(true);

  await context.setOffline(true);
  // A child who never walked has no pictures of it, and then stands at the next stage.
  const missing: Array<string> = [];
  page.on("requestfailed", (request) => {
    // The reload breaks off what the first page was still reading. That is no missing file.
    const left = request.failure()?.errorText === "net::ERR_ABORTED";
    if (!left && !request.url().includes("-walk-")) {
      missing.push(request.url());
    }
  });
  await page.clock.install();
  await page.reload();
  await expect(page.locator(".village canvas")).toBeVisible();
  await newPlayer(page, () =>
    tapWhenReady(page, page.getByRole("button", { name: "Lewati", exact: true })),
  );
  await expect(page.locator(".shift-hand")).toBeVisible();
  await serveCustomer(page);
  await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
  expect(missing).toEqual([]);
});
