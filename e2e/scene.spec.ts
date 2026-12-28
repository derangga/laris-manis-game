// The scenes of the story between two worlds. Each plays by itself once.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, passShift, serveMarket, tapWhenReady } from "./play";

// Before the page loads, or tapWhenReady() starts its time again, and the title takes the first tap
// for one that came too soon.
test.beforeEach(({ page }) => page.clock.install());
// A route that still reads a chunk as the test ends must not fail it.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const tap = (page: Page, name: string | RegExp) =>
  tapWhenReady(page, page.getByRole("button", { name, exact: true }));
const region = (page: Page, name: string) => page.getByRole("region", { name });
const market = (page: Page) => region(page, "Dunia 2: Pasar");
const line = (page: Page, at: number) => page.getByRole("img", { name: `Bagian ${at} dari 6` });

const TWO = { stars: 2, gold: false };
// 1-4 is passed, and World 1 has 8 stars.
const PASSED = { "1-1": TWO, "1-2": TWO, "1-3": TWO, "1-4": TWO };
const SETTINGS = { timer: true, sound: false, music: false };

// Once, so a reload keeps what was played.
async function start(page: Page, progress: Record<string, typeof TWO> = PASSED) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress,
    failsInARow: {},
    settings: SETTINGS,
    profileId: null,
  });
  await page.addInitScript((value) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "yes");
      localStorage.setItem("larismanis.save", value);
    }
  }, save);
  await page.goto("/");
}

const saved = async (page: Page) => {
  const text = await page.evaluate(() => localStorage.getItem("larismanis.save")!);
  return JSON.parse(text) as Record<string, unknown>;
};

async function read(page: Page) {
  for (let at = 1; at <= 6; at++) {
    await expect(line(page, at)).toBeVisible();
    await tap(page, "Lanjut");
  }
}

test("from Main the scene plays once, and an old save keeps its child, stars and settings", async ({
  page,
}) => {
  await start(page);
  await tap(page, "Main");
  await expect(line(page, 1)).toBeVisible();
  // Closing the game in the middle plays it again.
  await tap(page, "Lanjut");
  await expect(line(page, 2)).toBeVisible();
  await page.reload();
  await tap(page, "Main");
  await read(page);
  await expect(market(page)).toBeFocused();
  expect(await saved(page)).toEqual({
    version: 1,
    player: "tala",
    progress: PASSED,
    failsInARow: {},
    settings: SETTINGS,
    profileId: null,
    seen: ["market"],
  });
  await page.reload();
  await tap(page, "Main");
  await expect(market(page)).toBeVisible();
});

test("from the gate the scene plays once, also not after a failed 2-1", async ({ page }) => {
  test.slow();
  const { "1-4": _, ...before } = PASSED;
  await start(page, before);
  await tap(page, "Main");
  await tap(page, /^Warung 1-4, /);
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  await passShift(page);
  await tap(page, "Lanjut");
  await tap(page, "Buka Pasar");
  await read(page);
  await expect(market(page)).toBeFocused();

  await tap(page, /^Pasar 2-1, /);
  await tap(page, "Mulai");
  // The clock starts after the guide, at the first customer.
  await serveMarket(page);
  await endShift(page);
  await tap(page, "Peta");
  await expect(market(page)).toBeVisible();
  await tap(page, "Kembali ke Dunia 1");
  await tap(page, "Buka Pasar");
  await expect(market(page)).toBeVisible();
  await page.reload();
  await tap(page, "Main");
  await expect(market(page)).toBeVisible();
});

test("Lewati counts as seen, also for a tab that was open already", async ({ page, context }) => {
  await start(page);
  const other = await context.newPage();
  await other.clock.install();
  await other.goto("/");
  await expect(other.getByRole("button", { name: "Main", exact: true })).toBeVisible();

  await page.bringToFront();
  await tap(page, "Main");
  await tap(page, "Lewati");
  await expect(market(page)).toBeVisible();

  await other.bringToFront();
  await tap(other, "Main");
  await expect(market(other)).toBeVisible();
});

test("a child with a star on 2-1 gets no scene", async ({ page }) => {
  await start(page, { ...PASSED, "2-1": TWO });
  await tap(page, "Main");
  await expect(market(page)).toBeVisible();
});

test.describe("with a download that fails", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  test("without its pictures the scene can still be read and passed", async ({ page }) => {
    await page.route(/\.webp$/, (route) => route.abort());
    await start(page);
    await tap(page, "Main");
    await expect(page.locator(".opening-bubble")).toContainText("Nenek terkenal");
    await read(page);
    await expect(market(page)).toBeVisible();
  });

  for (const [what, words] of [
    ["the rule", "storyBefore"],
    ["the scene", "scene-market-1"],
  ] as const) {
    test(`without ${what} the child goes on to the map`, async ({ page }) => {
      let stopped = 0;
      await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
        const response = await route.fetch();
        const code = await response.text();
        // The chunk itself, not one that only names it.
        const found =
          words === "storyBefore"
            ? code.includes("as storyBefore")
            : code.includes(words) && code.includes("name:`market`");
        if (found) {
          stopped++;
          return route.abort();
        }
        return route.fulfill({ response });
      });
      await start(page);
      await tap(page, "Main");
      await expect(market(page)).toBeVisible();
      expect(stopped).toBeGreaterThan(0);
      // Not seen, so it comes another time.
      expect((await saved(page))["seen"]).toBeUndefined();
    });
  }
});

// No scene before a shift is built yet, so this test moves the market's to 2-1 in the build.
test.describe("a scene before a shift", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  const beforeTwo = (page: Page, broken = false) =>
    page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      if (broken && code.includes("as storyBefore")) {
        return route.abort();
      }
      return route.fulfill({ response, body: code.replace("scenes:{map:", 'scenes:{"2-1":') });
    });

  async function mulai(page: Page) {
    await tap(page, "Main");
    await expect(market(page)).toBeVisible();
    await tap(page, /^Pasar 2-1, /);
    await tap(page, "Mulai");
  }

  test("plays after Mulai, once, and not after the shift", async ({ page }) => {
    test.slow();
    await beforeTwo(page);
    await start(page);
    await mulai(page);
    await read(page);
    await serveMarket(page);
    await endShift(page);
    await tap(page, "Peta");
    await expect(market(page)).toBeVisible();
    expect((await saved(page))["seen"]).toEqual(["market"]);
    await tap(page, /^Pasar 2-1, /);
    await tap(page, "Mulai");
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  });

  test("that does not download leaves the shift open", async ({ page }) => {
    await beforeTwo(page, true);
    await start(page);
    await mulai(page);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  });
});

// Words that reach past the window, or cover a face, the dots or a button.
const faults = (page: Page) =>
  page.evaluate(() => {
    const boxes = (selector: string) =>
      [...document.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
    const eyes = boxes(".village-picture:not([hidden]) .shut-eyes");
    const kept = [...eyes, ...boxes(".opening-dots span"), ...boxes(".opening-buttons button")];
    const found: Array<string> = eyes.length < 2 ? ["no eyes"] : [];
    for (const element of document.querySelectorAll(".opening-bubble")) {
      // With the tail, which hangs under the bubble.
      for (const part of [element, ...element.querySelectorAll("*")]) {
        const { left, top, right, bottom } = part.getBoundingClientRect();
        if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) {
          found.push(`${element.textContent} is outside the window`);
        }
        if (
          kept.some((e) => e.left < right && e.right > left && e.top < bottom && e.bottom > top)
        ) {
          found.push(`${element.textContent} covers a face, a dot or a button`);
        }
      }
    }
    return [...new Set(found)];
  });

for (const viewport of [
  { width: 640, height: 360 },
  { width: 844, height: 390 },
  { width: 936, height: 390 },
  { width: 1024, height: 768 },
]) {
  test.describe(`at ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });

    test("no words of the scene leave the window or cover a face", async ({ page }, info) => {
      await start(page);
      await tap(page, "Main");
      for (let at = 1; at <= 6; at++) {
        await expect(line(page, at)).toBeVisible();
        await expect
          .poll(() =>
            page
              .locator(".village-picture:not([hidden]) img")
              .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
          )
          .toBe(true);
        expect(await faults(page)).toEqual([]);
        const shots = process.env["SHOTS"];
        if (shots && info.project.name === "chromium") {
          await page.screenshot({
            path: `${shots}/${viewport.width}x${viewport.height}-${at}.png`,
          });
        }
        await tap(page, "Lanjut");
      }
    });
  });
}
