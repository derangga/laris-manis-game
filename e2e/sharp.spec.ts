// Every large still picture is as sharp as the screen, and a page asks for only one of its two sizes.
// The decoded pictures of a 3D world are closed with it.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { serveCustomer, tapWhenReady } from "./play";

declare global {
  // Every picture that the page decoded. A closed one is 0 wide.
  var decoded: Array<ImageBitmap>;
  // How wide each was then.
  var born: Array<number>;
}

// The map is as high as the screen, so on a tablet it is much wider than the screen and needs more pixels.
const SCREENS = [
  { name: "a phone", width: 844, height: 390, ratio: 3, large: false, largeMap: false },
  { name: "a tablet", width: 1180, height: 820, ratio: 2, large: false, largeMap: true },
  { name: "a computer", width: 1512, height: 860, ratio: 2, large: true, largeMap: true },
  { name: "a monitor", width: 1920, height: 950, ratio: 1, large: false, largeMap: false },
];

const tap = (page: Page, name: string) =>
  tapWhenReady(page, page.getByRole("button", { name, exact: true }));

// How far the widest picture on the screen is stretched. `srcset` changes naturalWidth, so the file is
// measured by itself. Infinity while a picture is missing or not there yet.
const stretched = (page: Page) =>
  page.evaluate(async () => {
    const wide = [...document.images].filter(
      (image) => image.getBoundingClientRect().width >= innerWidth * 0.9,
    );
    if (!wide.length || wide.some((image) => !image.complete || !image.naturalWidth)) {
      return Infinity;
    }
    const all = wide.map(async (image) => {
      const file = Object.assign(new Image(), { src: image.currentSrc });
      await file.decode();
      return (image.getBoundingClientRect().width * devicePixelRatio) / file.naturalWidth;
    });
    return Math.max(...(await Promise.all(all)));
  });

for (const { name, width, height, ratio, large, largeMap } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: ratio });

    test("the title, the story, the choice and the map are sharp", async ({ page }) => {
      const asked = new Set<string>();
      page.on("request", (request) => {
        const picture = /\/((?:village|story-\d|choose|warung)(?:-large)?)-[\w-]{8}\.webp$/.exec(
          request.url(),
        )?.[1];
        if (picture) {
          asked.add(picture);
        }
      });
      await page.clock.install();
      await page.goto("/");
      await expect(page.locator(".title-picture")).toBeVisible();
      const sharp = () => expect.poll(() => stretched(page)).toBeLessThan(1.1);
      await sharp();
      await tap(page, "Main");
      for (let line = 1; line <= 6; line++) {
        await sharp();
        await tap(page, "Lanjut");
      }
      await expect(page.locator(".choose-shop")).toBeVisible();
      await sharp();
      await tap(page, "Tala");
      await tap(page, "Pilih Tala");
      await expect(page.getByRole("button", { name: /^Warung 1-1/ })).toBeVisible();
      await sharp();

      const names = ["choose", "story-1", "story-2", "story-3", "story-4", "village"];
      expect([...asked].toSorted()).toEqual([
        ...names.map((one) => (large ? `${one}-large` : one)),
        largeMap ? "warung-large" : "warung",
      ]);
    });
  });
}

// A cheap phone has no memory for the pictures of two worlds.
test.describe("the pictures of a world", () => {
  const passed = { stars: 3, gold: false };
  // Main leads to the market.
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": passed, "1-2": passed, "1-3": passed, "1-4": passed, "2-1": passed },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["bakery"],
  });
  const play = async (page: Page, stage: RegExp) => {
    await tapWhenReady(page, page.getByRole("button", { name: stage }));
    await tap(page, "Mulai");
  };
  const toMap = async (page: Page) => {
    await tap(page, "Jeda");
    await tap(page, "Peta");
  };
  const served = (page: Page) => page.getByLabel(/pelanggan terlayani$/);
  const widths = (page: Page) =>
    page.evaluate(() => globalThis.decoded.map((picture) => picture.width));
  // The grounds that are still open: the one inside a model, and the sharp one of a phone.
  const grounds = async (page: Page) =>
    (await widths(page)).filter((width) => width > 512).toSorted((a, b) => a - b);

  test.beforeEach(async ({ page }) => {
    // Without a graphics card the processor draws every frame of the fake clock.
    test.slow();
    await page.addInitScript((value) => {
      localStorage.setItem("larismanis.save", value);
      // The same customers each time.
      Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
      globalThis.decoded = [];
      globalThis.born = [];
      const decode = createImageBitmap;
      Object.assign(globalThis, {
        async createImageBitmap(source: Blob, options: ImageBitmapOptions) {
          const picture = await decode(source, options);
          globalThis.decoded.push(picture);
          globalThis.born.push(picture.width);
          return picture;
        },
      });
    }, save);
    await page.clock.install();
  });

  test("are closed when the player leaves it", async ({ page }) => {
    const errors: Array<string> = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.goto("/");
    await tap(page, "Main");
    await tap(page, "Kembali ke Dunia 1");
    await play(page, /^Warung 1-2/);
    await expect(served(page)).toBeVisible();
    await expect.poll(() => grounds(page)).toEqual([1536, 3072]);
    // The size of a picture of the shop. An empty one makes a small file.
    const detail = async () => {
      await page.clock.runFor(100);
      return (await page.screenshot({ clip: { x: 0, y: 60, width: 420, height: 160 } })).length;
    };
    // The first customer has walked up.
    await page.clock.runFor(4000);
    const whole = await detail();
    const village = (await widths(page)).length;

    await toMap(page);
    await tap(page, "Buka Pasar");
    await play(page, /^Pasar 2-2/);
    await expect(served(page)).toBeVisible();
    await expect.poll(() => grounds(page)).toEqual([1536, 3072]);
    const now = await widths(page);
    expect(now.slice(0, village).filter((width) => width > 0)).toEqual([]);
    expect(now.length).toBeGreaterThan(village);
    expect(now.slice(village)).not.toContain(0);

    await toMap(page);
    await tap(page, "Kembali ke Dunia 1");
    await play(page, /^Warung 1-2/);
    await expect(served(page)).toBeVisible();
    await expect.poll(() => grounds(page)).toEqual([1536, 3072]);
    await page.clock.runFor(4000);
    await expect.poll(detail).toBeGreaterThan(whole * 0.8);
    await serveCustomer(page);
    await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test.describe("that comes in late", () => {
    // The service worker would answer for the network, which this test holds back.
    test.use({ serviceWorkers: "block" });

    test("are closed when another one was asked for", async ({ page }) => {
      const hold = async (files: RegExp) => {
        const late = Promise.withResolvers<void>();
        await page.route(files, async (route) => {
          await late.promise;
          await route.continue();
        });
        return late.resolve;
      };
      const sendVillage = await hold(/\/village-[\w-]{8}\.glb$/);
      const sendMarket = await hold(/\/market[\w-]+\.glb$/);
      await page.goto("/");
      // The loading screen waits 8 s for the model of World 1.
      await page.clock.fastForward(8000);
      await tap(page, "Main");
      // Once the market is asked for, nobody waits for World 1 any more.
      const asked = page.waitForRequest(/\/market[\w-]+\.glb$/);
      await play(page, /^Pasar 2-2/);
      await asked;

      // World 1 comes in first, with its sharp floor.
      sendVillage();
      await expect.poll(() => page.evaluate(() => globalThis.born)).toContain(3072);
      await expect.poll(async () => (await widths(page)).filter((width) => width > 0)).toEqual([]);
      const village = (await widths(page)).length;

      sendMarket();
      await expect.poll(() => grounds(page)).toEqual([1536, 3072]);
      const now = await widths(page);
      expect(now.slice(0, village).filter((width) => width > 0)).toEqual([]);
      expect(now.slice(village)).not.toContain(0);
      await expect(served(page)).toBeVisible();
    });
  });
});
