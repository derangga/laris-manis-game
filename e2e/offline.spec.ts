// The service worker keeps the game, and the village with it.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { newPlayer, serveCustomer, serveMarket, tapWhenReady } from "./play";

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

async function openStage(page: Page) {
  const tap = (name: string | RegExp) =>
    tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await tap("Main");
  await tap(/^Pasar 2-1/);
  await tap("Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

// Until everything of the market is kept on the phone.
async function openMarketOnce(page: Page) {
  const passed = { stars: 3, gold: false };
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": passed, "1-2": passed, "1-3": passed, "1-4": passed },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  const kept = (end: RegExp) =>
    page.evaluate(async (source) => {
      const names = await caches.keys();
      const all = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
      return all.flat().some(({ url }) => new RegExp(source).test(url));
    }, end.source);
  await page.clock.install();
  await page.goto("/");
  await expect(page.locator(".village canvas")).toBeVisible();
  await expect.poll(() => kept(/village-[\w-]+\.glb$/)).toBe(true);
  await openStage(page);
  await expect.poll(() => kept(/market-[\w-]+\.glb$/)).toBe(true);
  // What only 2D draws comes a little later, for when 3D fails without internet.
  await expect.poll(() => kept(/market-drawings-[\w-]+\.js$/)).toBe(true);
  // The next worlds share files with the market, and still wait until a child opens them.
  expect(await kept(/(bakery|minimarket)-[\w-]+\.js$|__world\/(bakery|minimarket)$/)).toBe(false);
}

test("after one visit to the market, 2-1 plays in 3D without internet", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  await openMarketOnce(page);

  await context.setOffline(true);
  const missing: Array<string> = [];
  page.on("requestfailed", (request) => {
    const left = request.failure()?.errorText === "net::ERR_ABORTED";
    if (!left && !request.url().includes("-walk-")) {
      missing.push(request.url());
    }
  });
  await page.reload();
  await expect(page.locator(".village canvas")).toBeVisible();
  await openStage(page);
  await serveMarket(page);
  await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
  await expect(page.locator(".change-hand, .change-note")).toHaveCount(0);
  expect(missing).toEqual([]);
});

test("without internet the market is still played in 2D where 3D fails", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  await openMarketOnce(page);
  await context.setOffline(true);
  // No 3D from here on, as on a phone that ran out of graphics memory.
  await page.addInitScript(() => {
    Reflect.deleteProperty(window, "WebGL2RenderingContext");
  });
  await page.reload();
  await openStage(page);
  await serveMarket(page);
  await expect(page.locator(".village canvas")).toHaveCount(0);
  await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
});
