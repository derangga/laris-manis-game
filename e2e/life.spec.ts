// The things that move on a map, and a tap on an animal.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import warung from "../apps/web/src/map/life/warung.json" with { type: "json" };
import { tapWhenReady } from "./play";

let errors: Array<string>;
// Every file of the moving things that was asked for.
let asked: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  asked = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("request", (request) => {
    if (/-life-|\/life-/.test(request.url())) {
      asked.push(request.url());
    }
  });
  await page.route("**/*.glb", (route) => route.abort());
  await page.clock.install();
});
test.afterEach(() => expect(errors).toEqual([]));

// The box of what moves, with a canvas for each thing.
const life = (page: Page) => page.locator(".map-life");
const tap = (page: Page, name: RegExp) => tapWhenReady(page, page.getByRole("button", { name }));

async function openMap(page: Page, address = "/", sound = false) {
  const save = JSON.stringify({
    version: 1,
    player: "bimo",
    progress: { "1-1": { stars: 3, gold: true } },
    failsInARow: {},
    settings: { timer: true, sound, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto(address);
  await tap(page, /^Main$/);
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
}

// The sheet comes in real time, which the game's clock does not move.
async function moving(page: Page) {
  await expect(async () => {
    await page.clock.runFor(50);
    await expect(life(page)).toHaveCount(1, { timeout: 100 });
  }).toPass();
}

// What is drawn over one part of the map, in pixels of the large map. All of it without one.
const drawn = (page: Page, part?: ReadonlyArray<number>) =>
  life(page).evaluate(
    (element, [x = 0, y = 0, width = 0, height = 0]) => {
      const map = element.getBoundingClientRect();
      const scale = map.width / 3376;
      const copy = document.createElement("canvas");
      [copy.width, copy.height] = [width * scale, height * scale];
      const context = copy.getContext("2d")!;
      for (const canvas of element.querySelectorAll("canvas")) {
        const box = canvas.getBoundingClientRect();
        const [left, top] = [box.x - map.x - x * scale, box.y - map.y - y * scale];
        context.drawImage(canvas, left, top, box.width, box.height);
      }
      return copy.toDataURL();
    },
    part ?? [0, 0, 3376, 2960],
  );

// The first hen: the part of the map where it stands, and the place of its middle on the screen.
async function hen(page: Page) {
  const { under = 0 } = warung.movers.find(({ kind }) => kind === "hen")!;
  const [, , width = 0, height = 0, x = 0, y = 0] = warung.cells[under]!;
  const box = (await life(page).boundingBox())!;
  const unit = box.width / 3376;
  return {
    part: [x, y, width, height],
    x: box.x + (x + width / 2) * unit,
    y: box.y + box.height - (2960 - y - height / 2) * unit,
  };
}

// Every rest is the longest, so nothing starts for a while by itself.
const still = (page: Page) =>
  page.addInitScript(() => {
    Math.random = () => 0.999;
  });

test("the map moves", async ({ page }) => {
  await openMap(page);
  await moving(page);
  await expect(life(page)).toHaveAttribute("aria-hidden", "true");
  const seen = new Set<string>();
  for (let i = 0; i < 20; i++) {
    await page.clock.runFor(1000);
    seen.add(await drawn(page));
  }
  expect(seen.size).toBeGreaterThan(2);
});

test("a tap on a hen makes it react at once", async ({ page }) => {
  await still(page);
  await openMap(page);
  await moving(page);
  const spot = await hen(page);
  await page.clock.runFor(100);
  const before = await drawn(page, spot.part);
  await page.touchscreen.tap(spot.x, spot.y);
  await page.clock.runFor(100);
  expect(await drawn(page, spot.part)).not.toBe(before);
});

// Counts every sound that starts.
const listen = (page: Page) =>
  page.addInitScript(() => {
    const { start } = AudioBufferSourceNode.prototype;
    const counted = window as unknown as { heard: number };
    counted.heard = 0;
    AudioBufferSourceNode.prototype.start = function (...args) {
      counted.heard++;
      start.apply(this, args);
    };
  });
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: number }).heard);

for (const [sound, times] of [
  [true, 1],
  [false, 0],
] as const) {
  test(`with the sound ${sound ? "on" : "off"}, a hop of a hen is heard ${times} times`, async ({
    page,
  }) => {
    await still(page);
    await listen(page);
    await openMap(page, "/", sound);
    await moving(page);
    const spot = await hen(page);
    await page.clock.runFor(100);
    const before = await heard(page);
    await page.touchscreen.tap(spot.x, spot.y);
    await page.clock.runFor(100);
    // A tap during the hop does not count.
    await page.touchscreen.tap(spot.x, spot.y);
    await page.clock.runFor(2000);
    expect((await heard(page)) - before).toBe(times);
  });
}

test("a tap on the face of Oyen makes him look up", async ({ page }) => {
  await still(page);
  await listen(page);
  await openMap(page, "/", true);
  await moving(page);
  await page.clock.runFor(100);
  const look = warung.movers.find(({ kind }) => kind === "oyen")!.clips.look!;
  const [cell = 0] = look.frames.find(([one = -1]) => one >= 0)!;
  const [, , width = 0, height = 0, x = 0, y = 0] = warung.cells[cell]!;
  const box = (await life(page).boundingBox())!;
  const unit = box.width / 3376;
  const part = [x, y, width, height];
  const before = await drawn(page, part);
  const quiet = await heard(page);
  // His face is in the left half: the tail is right of it.
  await page.touchscreen.tap(
    box.x + (x + width / 4) * unit,
    box.y + box.height - (2960 - y - height / 3) * unit,
  );
  await page.clock.runFor(200);
  expect(await drawn(page, part)).not.toBe(before);
  // He says nothing.
  expect(await heard(page)).toBe(quiet);
});

test("where a stage lies over an animal, the tap is the stage's", async ({ page }) => {
  await still(page);
  await openMap(page);
  await moving(page);
  const spot = await hen(page);
  await page.clock.runFor(700);
  const before = await drawn(page, spot.part);
  // A stage moved onto the hen: it lies above the map, wherever it is.
  await page.getByRole("button", { name: /^Warung 1-2/ }).evaluate((button, { x, y }) => {
    const box = button.getBoundingClientRect();
    const scale = box.width / (button as HTMLElement).offsetWidth;
    const style = (button as HTMLElement).style;
    style.left = `${Number.parseFloat(style.left) + (x - box.x - box.width / 2) / scale}px`;
    style.top = `${Number.parseFloat(style.top) + (y - box.y - box.height / 2) / scale}px`;
  }, spot);
  await page.touchscreen.tap(spot.x, spot.y);
  await expect(page.getByRole("dialog")).toBeVisible();
  await tap(page, /^Tutup/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.clock.runFor(100);
  expect(await drawn(page, spot.part)).toBe(before);
});

test("nothing moves while the card is open", async ({ page }) => {
  await openMap(page);
  await moving(page);
  await tap(page, /^Warung 1-2/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.clock.runFor(100);
  const before = await drawn(page);
  await page.clock.runFor(20_000);
  expect(await drawn(page)).toBe(before);
  await tap(page, /^Tutup/);
  await expect(async () => {
    await page.clock.runFor(1000);
    expect(await drawn(page)).not.toBe(before);
  }).toPass();
});

test("opening the map again and again leaves nothing behind", async ({ page }) => {
  // After the clock of the test, so that it is its timers that are counted.
  await page.addInitScript(() => {
    const waiting = new Set<number>();
    const [start, clear] = [window.setTimeout, window.clearTimeout];
    window.setTimeout = ((done: () => void, ms?: number) => {
      const id = Number(
        start(() => {
          waiting.delete(id);
          done();
        }, ms),
      );
      waiting.add(id);
      return id;
    }) as unknown as typeof setTimeout;
    window.clearTimeout = ((id: number) => {
      waiting.delete(id);
      clear(id);
    }) as unknown as typeof clearTimeout;
    Object.assign(window, { waiting });
  });
  const timers = () =>
    page.evaluate(() => (window as unknown as { waiting: Set<number> }).waiting.size);
  await openMap(page);
  await moving(page);
  const counts: Array<number> = [];
  for (let i = 0; i < 10; i++) {
    await tap(page, /^Kembali/);
    await expect(page.locator(".map-village")).toHaveCount(0);
    await tap(page, /^Main$/);
    await moving(page);
    await expect(life(page)).toHaveCount(1);
    await page.clock.runFor(2000);
    counts.push(await timers());
  }
  expect(counts.at(-1)).toBeLessThanOrEqual(counts[0]! + 2);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("nothing of the moving map is asked for", async ({ page }) => {
    await openMap(page);
    await expect(page.locator(".map-village img")).toHaveJSProperty("complete", true);
    await page.clock.runFor(3000);
    await expect(life(page)).toHaveCount(0);
    expect(asked).toEqual([]);
  });
});

test("the address of 2D asks for nothing of the moving map", async ({ page }) => {
  await openMap(page, "/?look=2d");
  await page.clock.runFor(3000);
  await expect(page.locator(".map-village")).toHaveCount(0);
  expect(asked).toEqual([]);
});

test.describe("without a service worker", () => {
  // It would fetch past the route.
  test.use({ serviceWorkers: "block" });

  test("a sheet that does not download leaves the map as it is", async ({ page }) => {
    let refused = 0;
    await page.route("**/*-life-*.webp", (route) => {
      refused++;
      return route.abort();
    });
    await openMap(page);
    await expect(async () => {
      await page.clock.runFor(100);
      expect(refused).toBeGreaterThan(0);
    }).toPass();
    await page.clock.runFor(3000);
    await expect(life(page)).toHaveCount(0);
    await expect(page.locator(".map-village img")).toBeVisible();
  });
});

test("the first visit to the title keeps no picture of the moving maps", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "Playwright's WebKit has no service worker here.");
  await page.goto("/");
  const kept = () =>
    page.evaluate(async () => {
      const names = await caches.keys();
      const all = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
      return all.flat().map(({ url }) => url);
    });
  await expect
    .poll(async () =>
      (await kept()).some((url) => url.endsWith("warung-large.webp") || url.includes("/assets/")),
    )
    .toBe(true);
  await page.clock.runFor(5000);
  expect((await kept()).filter((url) => /-life-.*\.webp$/.test(url))).toEqual([]);
});
