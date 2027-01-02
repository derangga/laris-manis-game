// The service worker keeps the game, and the village with it.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { deploy } from "./deploy";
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

test("the first download has no sharp floor, which only a phone that draws asks for", async ({
  page,
}) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, "WebGL2RenderingContext"));
  await page.goto("/");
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

// Opens the title with these stages passed, from the server of the tests or another. Gives back what says whether a file is kept.
async function open(
  page: Page,
  progress: Record<string, typeof passed>,
  seen = ["market", "bakery", "minimarket", "hypermarket", "grandopening"],
  url = "/",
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
  await page.goto(url);
  await expect(page.locator(".village canvas")).toBeVisible();
  await expect.poll(() => kept(/village-[\w-]+\.glb$/)).toBe(true);
  return kept;
}

// A picture of the market's scene, which a child who saw it does not ask for.
const SCENE = /\/scene-market-1-[\w-]{8}\.webp$/;

// Until everything of the market is kept on the phone.
async function openMarketOnce(page: Page) {
  const kept = await open(page, WORLD_1);
  // Nothing of a later world comes with the first visit.
  expect(await kept(/(market|bakery)[\w-]*\.(glb|webp)$/)).toBe(false);
  await openStage(page);
  await expect.poll(() => kept(/\/market-people-[\w-]+\.glb$/)).toBe(true);
  await expect.poll(() => kept(/\/market-(?!people)[\w-]+\.glb$/)).toBe(true);
  // Its scenes come a little later, for playing offline.
  await expect.poll(() => kept(SCENE)).toBe(true);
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

const BIMO = /\/bimo-[\w-]{8}\.glb$/;

test("a child who chose Bimo plays with him without internet", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit is not tried offline here.");
  test.slow();
  const kept = await open(page, { "1-1": passed });
  const tap = (name: string | RegExp) =>
    tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await tap("Main");
  await tap(/^Ganti pemain/);
  await tap("Bimo");
  await tap("Pilih Bimo");
  // World 1 came with the title. He comes with the choice, before any stage.
  await expect.poll(() => kept(BIMO)).toBe(true);

  await context.setOffline(true);
  await tap(/^Warung 1-2/);
  await tap("Mulai");
  await serveCustomer(page);
  await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
});

test("a visit of a Tala player asks for nothing of Bimo's model", async ({ page }) => {
  const asked: Array<string> = [];
  page.on("request", (request) => {
    if (BIMO.test(request.url())) {
      asked.push(request.url());
    }
  });
  const kept = await open(page, { "1-1": passed });
  await openStage(page, /^Warung 1-2/);
  expect(asked).toEqual([]);
  expect(await kept(BIMO)).toBe(false);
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
    await expect(page.locator(".shift")).toBeVisible();
    await serve(page);
    await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
    expect(missing).toEqual([]);
  });
}

const workerCode = async (page: Page, url: string) =>
  (await page.request.get(`${url}sw.js`)).text();

const NO_HTTP_CACHE = "Playwright's WebKit does not keep a file in its HTTP cache.";

test("the first visit downloads each file once, and sw.js lists each once", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", NO_HTTP_CACHE);
  const server = await deploy();
  const kept = await open(page, {}, [], server.url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await expect.poll(() => kept(/village-ground-[\w-]{8}\.webp$/)).toBe(true);
  const twice = [...server.sent].filter(
    ([path, times]) => path.startsWith("/assets/") && times > 1,
  );
  expect(twice).toEqual([]);

  const listed = (await workerCode(page, server.url)).match(/["'`]\/assets\/[^"'`]+["'`]/g) ?? [];
  expect(listed.length).toBeGreaterThan(0);
  expect(listed).toEqual([...new Set(listed)]);
  server.close();
});

test("a wrong file in the browser's cache is refused and fetched again", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", NO_HTTP_CACHE);
  const server = await deploy();
  // A page of the same site that starts no worker.
  await page.goto(`${server.url}privasi.html`);
  // A picture of the first list, where no worlds follow the hash.
  const first = /["'`](\/assets\/[^"'`]+\.webp)["'`],["'`]sha256-[^"'`]+["'`]\]/;
  const path = first.exec(await workerCode(page, server.url))![1]!;
  const asked = () => page.evaluate(async (url) => (await fetch(url)).text(), path);
  server.serve(path, "wrong");
  await asked();
  server.serve(path);
  expect(await asked()).toBe("wrong");

  await page.goto(server.url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  const kept = await page.evaluate(
    async (url) => (await caches.match(url, { ignoreVary: true }))?.text(),
    path,
  );
  expect(kept).toBeDefined();
  expect(kept).not.toBe("wrong");
  expect(server.sent.get(path)).toBe(2);
  server.close();
});

test("a new version downloads only what changed, and then plays without internet", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit does not reload a page offline.");
  test.slow();
  const server = await deploy();
  const kept = await open(page, WORLD_1, undefined, server.url);
  await openStage(page);
  await expect.poll(() => kept(SCENE)).toBe(true);

  // Until the new version is in, or given up.
  const update = () =>
    page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
      const worker = registration.installing ?? registration.waiting!;
      while (worker.state === "installing") {
        await new Promise((resolve) => {
          worker.addEventListener("statechange", resolve, { once: true });
        });
      }
      return worker.state;
    });
  const changed = "/manifest.webmanifest";
  const cache = server.update({ [changed]: "{}" });
  server.serve(changed, null);
  server.sent.clear();
  expect(await update()).toBe("redundant");
  // A version with a missing file says of no world that the player has it.
  const marks = await page.evaluate(async (name) => {
    const keys = await (await caches.open(name)).keys();
    return keys.filter(({ url }) => url.includes("__world")).length;
  }, cache);
  expect(marks).toBe(0);

  server.serve(changed, "{}");
  expect(await update()).toBe("installed");
  expect([...server.sent.keys()].toSorted()).toEqual([changed, "/sw.js"]);

  // As "Coba lagi" on the no-internet card does.
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    registration.waiting!.postMessage("take over");
  });
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([cache]);
  expect(await kept(SCENE)).toBe(true);

  server.close();
  const missing: Array<string> = [];
  page.on("requestfailed", (request) => {
    const left = request.failure()?.errorText === "net::ERR_ABORTED";
    if (!left && !/-(walk|life)-|manifest/.test(request.url())) {
      missing.push(request.url());
    }
  });
  await page.reload();
  await expect(page.locator(".village canvas")).toBeVisible();
  // The market is the world that the title opens now.
  const tap = (name: string | RegExp) =>
    tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await tap("Main");
  await tap("Kembali ke Dunia 1");
  await tap(/^Warung 1-1, /);
  await tap("Mulai");
  await serveCustomer(page);
  await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
  expect(missing).toEqual([]);
});

// The game is open, and then a new version goes live: the market has a new name, and its old file is
// gone. Main asks for that file, and Nenek says that it did not come.
async function deployUnderOpenGame(page: Page) {
  const server = await deploy();
  await open(page, WORLD_1, undefined, server.url);
  const market = /\/assets\/market-[\w-]{8}\.js/.exec(await workerCode(page, server.url))![0];
  const cache = server.rename(market);
  // Gone after a reload.
  await page.evaluate(() => Object.assign(window, { before: true }));
  return { server, cache };
}
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const noInternet = (page: Page) => page.getByRole("dialog", { name: /^Internetnya putus/ });
const sameDocument = (page: Page) => page.evaluate(() => "before" in window);
const waiting = (page: Page) =>
  page.evaluate(
    async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state ?? "none",
  );

async function failToOpenMarket(page: Page) {
  await tapWhenReady(page, button(page, "Main"));
  await expect(noInternet(page)).toBeVisible();
}

test("after a deploy during an open game, one Coba lagi loads the new version", async ({
  page,
}) => {
  test.slow();
  const { server, cache } = await deployUnderOpenGame(page);
  await failToOpenMarket(page);

  const reloaded = page.waitForEvent("load");
  await tapWhenReady(page, button(page, "Coba lagi"));
  await reloaded;
  await expect(page.locator(".village canvas")).toBeVisible();
  await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([cache]);
  await openStage(page);
  server.close();
});

test("a new version that is slow to take over is loaded by the next Coba lagi", async ({
  page,
}) => {
  test.slow();
  const { server } = await deployUnderOpenGame(page);
  // The old worker is busy with a file, so the new one cannot take over from it yet.
  const busy = /\/assets\/bakery-[\w-]{8}\.glb/.exec(await workerCode(page, server.url))![0];
  const release = server.hold(busy);
  await page.evaluate((path) => void fetch(path), busy);
  await failToOpenMarket(page);

  await tapWhenReady(page, button(page, "Coba lagi"));
  await expect(noInternet(page)).toBeHidden();
  await expect(noInternet(page)).toBeVisible();
  expect(await sameDocument(page)).toBe(true);

  release();
  await expect.poll(() => waiting(page)).toBe("none");
  const reloaded = page.waitForEvent("load");
  await tapWhenReady(page, button(page, "Coba lagi"));
  await reloaded;
  server.close();
});

test("with a second tab open, Coba lagi keeps both on their version", async ({ page, context }) => {
  test.slow();
  const server = await deploy();
  await open(page, WORLD_1, undefined, server.url);
  const other = await context.newPage();
  await other.goto(server.url);
  await expect(other.locator(".village canvas")).toBeVisible();
  server.rename(/\/assets\/market-[\w-]{8}\.js/.exec(await workerCode(page, server.url))![0]);
  for (const one of [page, other]) {
    await one.evaluate(() => Object.assign(window, { before: true }));
  }
  await page.bringToFront();
  await failToOpenMarket(page);

  await tapWhenReady(page, button(page, "Coba lagi"));
  await expect(noInternet(page)).toBeHidden();
  await expect(noInternet(page)).toBeVisible();
  expect(await waiting(page)).toBe("installed");
  expect(await sameDocument(page)).toBe(true);
  expect(await sameDocument(other)).toBe(true);

  // A tap while the new version is asked to take over calls the retry off.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await tapWhenReady(page, button(page, "Coba lagi"));
  await page.clock.runFor(1000);
  await tapWhenReady(page, button(page, /^Warung 1-1, /));
  await page.clock.runFor(10_000);
  await page.clock.resume();
  // The download that must not come would fail in this time.
  await page.waitForTimeout(2000);
  await expect(noInternet(page)).toHaveCount(0);
  await expect(button(page, "Mulai")).toBeVisible();
  server.close();
});

test("with a bad connection or none, Coba lagi brings the card back", async ({ page }) => {
  test.slow();
  const { server } = await deployUnderOpenGame(page);
  await failToOpenMarket(page);

  // The look for a new version never ends.
  server.hold("/sw.js");
  await tapWhenReady(page, button(page, "Coba lagi"));
  await expect(noInternet(page)).toBeHidden();
  await expect(noInternet(page)).toBeVisible({ timeout: 8000 });

  // Without internet the next card may be up before the last one is seen to go.
  await noInternet(page).evaluate((card) => card.setAttribute("data-first", ""));
  server.close();
  await tapWhenReady(page, button(page, "Coba lagi"));
  await expect(page.locator("dialog.message:not([data-first])")).toBeVisible({ timeout: 3000 });
  expect(await sameDocument(page)).toBe(true);
});

for (const { doing, held } of [
  { doing: "looks for a new version", held: "/sw.js" },
  { doing: "installs the new version", held: "/index.html" },
]) {
  test(`a tap on something else while Coba lagi ${doing} calls it off`, async ({ page }) => {
    test.slow();
    const { server } = await deployUnderOpenGame(page);
    await failToOpenMarket(page);
    const release = server.hold(held);
    // From here the time only passes when the test says so.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    await tapWhenReady(page, button(page, "Coba lagi"));
    const note = page.getByRole("status").filter({ hasText: "Sebentar, tokonya disiapkan dulu." });
    await page.clock.runFor(1000);
    await expect(note).toBeVisible();
    await tapWhenReady(page, button(page, /^Warung 1-1, /));
    await page.clock.runFor(100);
    await expect(note).toHaveCount(0);

    release();
    await expect.poll(() => waiting(page)).toBe("installed");
    await page.clock.runFor(10_000);
    await page.clock.resume();
    // The reload that must not come would be over in this time.
    await page.waitForTimeout(2000);
    expect(await sameDocument(page)).toBe(true);
    await expect(button(page, "Mulai")).toBeVisible();
    await expect(noInternet(page)).toHaveCount(0);
    server.close();
  });
}
