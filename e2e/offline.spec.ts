// The service worker keeps the game, and the village with it.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  newPlayer,
  serveBasket,
  serveBread,
  serveCustomer,
  serveDeal,
  serveMarket,
  tapWhenReady,
} from "./play";

test("after one look at the title, World 1 plays in 3D without internet", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  await page.goto("/");
  await expect(page.locator(".village canvas")).toBeVisible();
  // The first visit has no service worker yet when the title asks for the model and the sharp floor.
  const kept = () =>
    page.evaluate(async () => {
      const names = await caches.keys();
      const all = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
      // By their hashes, which leaves out what says that the player has them.
      const file = /village-[\w-]{8}\.glb$|village-ground(-large)?-[\w-]{8}\.webp$/;
      return all.flat().flatMap(({ url }) => url.match(file)?.[0] ?? []);
    });
  await expect.poll(async () => (await kept()).length).toBe(2);
  // This screen is a phone's, so it has no use for the large floor.
  expect(await kept()).toContainEqual(expect.stringMatching(/^village-ground-[\w-]{8}\.webp$/));

  await context.setOffline(true);
  // A child who never walked has no pictures of it, and then stands at the next stage. One who never
  // opened the map has none of what moves on it.
  const missing: Array<string> = [];
  page.on("requestfailed", (request) => {
    // The reload breaks off what the first page was still reading. That is no missing file.
    const left = request.failure()?.errorText === "net::ERR_ABORTED";
    if (!left && !/-(walk|life)-/.test(request.url())) {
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

test("the first download has no sharp floor, which only a screen that draws 3D asks for", async ({
  page,
}) => {
  await page.goto("/?look=2d");
  const kept = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    const names = await caches.keys();
    const all = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return all.flat().map(({ url }) => url);
  });
  expect(kept.length).toBeGreaterThan(0);
  expect(kept.filter((url) => url.includes("-ground"))).toEqual([]);
});

test("after one visit to map 1, it moves without internet", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  const kept = await open(page, { "1-1": passed });
  const life = page.locator(".map-life");
  // The sheet comes in real time, which the game's clock does not move.
  const moving = () =>
    expect(async () => {
      await page.clock.runFor(50);
      await expect(life).toHaveCount(1, { timeout: 100 });
    }).toPass();
  const main = () => tapWhenReady(page, page.getByRole("button", { name: "Main", exact: true }));
  await main();
  await moving();
  await expect.poll(() => kept(/warung-life-[\w-]+\.webp$/)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await main();
  await moving();
  const drawn = () =>
    life.evaluate((element) =>
      Array.from(element.querySelectorAll("canvas"), (canvas) => canvas.toDataURL()).join(" "),
    );
  const first = await drawn();
  await expect(async () => {
    await page.clock.runFor(1000);
    expect(await drawn()).not.toBe(first);
  }).toPass();
});

async function openStage(page: Page, stage = /^Pasar 2-1/) {
  const tap = (name: string | RegExp) =>
    tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await tap("Main");
  await tap(stage);
  await tap("Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

const passed = { stars: 3, gold: false };
const WORLD_1 = { "1-1": passed, "1-2": passed, "1-3": passed, "1-4": passed };

// Opens the title with these stages passed. Gives back what says whether a file is kept.
async function open(
  page: Page,
  progress: Record<string, typeof passed>,
  seen = ["market", "bakery", "minimarket", "hypermarket", "grandopening"],
) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress,
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen,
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
  return kept;
}

// Until everything of the market is kept on the phone.
async function openMarketOnce(page: Page) {
  const kept = await open(page, WORLD_1);
  // Nothing of a later world comes with the first visit.
  expect(await kept(/(market|bakery)[\w-]*\.(glb|webp)$/)).toBe(false);
  await openStage(page);
  await expect.poll(() => kept(/\/market-people-[\w-]+\.glb$/)).toBe(true);
  await expect.poll(() => kept(/\/market-(?!people)[\w-]+\.glb$/)).toBe(true);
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
    if (!left && !/-(walk|life)-/.test(request.url())) {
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

test("after one visit to the market, its scene plays without internet", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  // Not seen, and each reload seeds the save again.
  const kept = await open(page, WORLD_1, []);
  const tap = (name: string) => tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await tap("Main");
  await expect(page.locator(".opening-bubble")).toBeVisible();
  for (const file of [/scene-market-1-[\w-]{8}\.webp$/, /scene-market-3-[\w-]{8}\.webp$/]) {
    await expect.poll(() => kept(file)).toBe(true);
  }
  // The rest of the world is filled in a few seconds later.
  await expect.poll(() => kept(/scene-market-shut-[\w-]{8}\.webp$/)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await tap("Main");
  for (let line = 1; line <= 6; line++) {
    await expect
      .poll(() =>
        page
          .locator(".village-picture:not([hidden]) img")
          .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
      )
      .toBe(true);
    await tap("Lanjut");
  }
  await expect(page.getByRole("region", { name: "Dunia 2: Pasar" })).toBeVisible();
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

const WORLD_2 = { "2-1": passed, "2-2": passed, "2-3": passed, "2-4": passed };
const WORLD_3 = { "3-1": passed, "3-2": passed, "3-3": passed, "3-4": passed };
const WORLD_4 = { "4-1": passed, "4-2": passed, "4-3": passed, "4-4": passed };
for (const { name, stage, serve, before, files, picture } of [
  {
    name: "bakery",
    stage: /^Toko Roti 3-1/,
    serve: serveBread,
    before: { ...WORLD_1, ...WORLD_2 },
    files: ["market-people", "bakery-people", "bakery"],
    picture: "bolu",
  },
  {
    name: "minimarket",
    stage: /^Minimarket 4-1/,
    serve: serveBasket,
    before: { ...WORLD_1, ...WORLD_2, ...WORLD_3 },
    files: ["market-people", "bakery-people", "minimarket-people", "minimarket"],
    picture: "apel",
  },
  {
    name: "hypermarket",
    stage: /^Hypermarket 5-1/,
    serve: serveDeal,
    before: { ...WORLD_1, ...WORLD_2, ...WORLD_3, ...WORLD_4 },
    files: [
      "market-people",
      "bakery-people",
      "minimarket-people",
      "hypermarket-people",
      "hypermarket",
    ],
    picture: "bola",
  },
]) {
  test(`after one visit to the ${name}, it plays in 3D without internet`, async ({
    page,
    context,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
    test.slow();
    const kept = await open(page, before);
    await openStage(page, stage);
    for (const file of files) {
      await expect.poll(() => kept(new RegExp(`/${file}-[\\w-]{8}\\.glb$`))).toBe(true);
    }
    // The pictures of the page come with the world.
    await expect.poll(() => kept(new RegExp(`/${picture}-[\\w-]+\\.webp$`))).toBe(true);
    // Nobody needs the older place.
    expect(await kept(/\/market-(?!people)[\w-]+\.glb$/)).toBe(false);

    await context.setOffline(true);
    const missing: Array<string> = [];
    page.on("requestfailed", (request) => {
      const left = request.failure()?.errorText === "net::ERR_ABORTED";
      if (!left && !/-(walk|life)-/.test(request.url())) {
        missing.push(request.url());
      }
    });
    await page.reload();
    await expect(page.locator(".village canvas")).toBeVisible();
    await openStage(page, stage);
    await expect(page.locator(".shift-solid")).toBeVisible();
    await serve(page);
    await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
    expect(missing).toEqual([]);
  });
}
