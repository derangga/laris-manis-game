// The maps of all four worlds in the look of the village, and the child who walks on it.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, passShift, serveBasket, serveBread, serveMarket, tapWhenReady } from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  // The shift is 2D, which a runner without a graphics card draws faster. The map is the same.
  await page.route("**/*.glb", (route) => route.abort());
  await page.clock.install();
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: RegExp) => page.getByRole("button", { name });
const tap = (page: Page, name: RegExp) => tapWhenReady(page, button(page, name));
const child = (page: Page) => page.locator(".map-kid");
const hand = (page: Page) => page.locator(".map-over .lm-point");
const walking = (page: Page) => page.locator('.map-kid-art[style*="-walk-"]');

// Where the child stands, from the left of the screen.
async function feet(page: Page) {
  const box = (await child(page).boundingBox())!;
  return box.x + box.width / 2;
}

// Passes 1-2, and gives where the child stood before.
async function passStage(page: Page, address = "/") {
  const save = JSON.stringify({
    version: 1,
    player: "bimo",
    progress: { "1-1": { stars: 3, gold: true } },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto(address);
  await tap(page, /^Main$/);
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
  const before = (await child(page).count()) ? await feet(page) : 0;
  await tap(page, /^Warung 1-2/);
  await tap(page, /^Mulai$/);
  await passShift(page);
  await tap(page, /^Lanjut$/);
  await expect(button(page, /^Warung 1-3, main berikutnya/)).toBeVisible();
  return before;
}

test("after a passed stage the child walks to the next one, once", async ({ page }) => {
  const before = await passStage(page);
  await expect(child(page)).toBeVisible();
  expect(Math.abs((await feet(page)) - before)).toBeLessThan(2);
  await expect(hand(page)).toHaveCount(0);

  // The pictures of the walk come in real time.
  await expect(async () => {
    await page.clock.runFor(50);
    await expect(walking(page)).toHaveCount(1, { timeout: 100 });
  }).toPass();
  // This walk takes about 4 seconds.
  await page.clock.runFor(2000);
  const halfway = await feet(page);
  expect(halfway).toBeGreaterThan(before + 30);

  await page.clock.runFor(4000);
  await expect(walking(page)).toHaveCount(0);
  await expect(hand(page)).toBeVisible();
  const there = await feet(page);
  expect(there).toBeGreaterThan(halfway + 30);

  // The same stage again: they are there already.
  await tap(page, /^Kembali/);
  await tap(page, /^Main$/);
  await expect(hand(page)).toBeVisible();
  expect(Math.abs((await feet(page)) - there)).toBeLessThan(2);
});

test("the next stage can be started while the child walks", async ({ page }) => {
  await passStage(page);
  await expect(hand(page)).toHaveCount(0);
  await tap(page, /^Warung 1-3/);
  await tap(page, /^Mulai$/);
  await expect(page.getByLabel(/^0 dari \d+ pelanggan terlayani$/)).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the child is at the next stage at once", async ({ page }) => {
    const before = await passStage(page);
    await expect(hand(page)).toBeVisible();
    expect(await feet(page)).toBeGreaterThan(before + 60);
  });
});

test("a walk that does not download leaves the child at the next stage", async ({ page }) => {
  await page.route("**/*-walk-*.webp", (route) => route.abort());
  const before = await passStage(page);
  await expect(hand(page)).toBeVisible();
  expect(await feet(page)).toBeGreaterThan(before + 60);
});

test("the address of 2D shows the drawn map, without the pictures", async ({ page }) => {
  const pictures: Array<string> = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".webp")) {
      pictures.push(request.url());
    }
  });
  await passStage(page, "/?look=2d");
  await expect(page.locator(".map-village")).toHaveCount(0);
  await expect(child(page)).toHaveCount(0);
  await expect(hand(page)).toBeVisible();
  expect(pictures).toEqual([]);
});

const THREE = { stars: 3, gold: true };

const TWO = { stars: 2, gold: false };
const MARKET = { name: "Pasar", region: "Dunia 2: Pasar", serve: serveMarket };
const WORLDS = ["1", "2", "3"].map((world) => [1, 2, 3, 4].map((at) => `${world}-${at}`));

// Passes a stage of a later world with every stage before it passed. `again`: it had two stars.
async function passStageOf(
  page: Page,
  world: typeof MARKET,
  stage: string,
  passed: ReadonlyArray<string>,
  again = false,
) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: Object.fromEntries([
      ...passed.map((one) => [one, THREE] as const),
      ...(again ? [[stage, TWO] as const] : []),
    ]),
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto("/");
  await tap(page, /^Main$/);
  if (again && stage.startsWith("3-")) {
    // The stars of the bakery open the minimarket, and Main leads there.
    await tap(page, /^Kembali ke Dunia 3$/);
  }
  if (again && stage.startsWith("4-")) {
    // And those of the minimarket open the hypermarket.
    await tap(page, /^Kembali ke Dunia 4$/);
  }
  await expect(page.getByRole("region", { name: world.region })).toBeVisible();
  await expect(page.locator(".map-village")).toBeVisible();
  const before = await feet(page);
  await tap(page, new RegExp(`^${world.name} ${stage}`));
  await tap(page, /^Mulai$/);
  // All of them, because the badge asks for three stars.
  const label = await page.getByLabel(/pelanggan terlayani$/).getAttribute("aria-label");
  const target = Number(label!.match(/dari (\d+)/)![1]);
  for (let count = 0; count < target; count++) {
    await world.serve(page);
  }
  await endShift(page);
  await tap(page, /^Lanjut$/);
  return before;
}

test("on the market map the child walks to the next stage too", async ({ page }) => {
  const before = await passStageOf(page, MARKET, "2-2", [...WORLDS[0]!, "2-1"]);
  await expect(button(page, /^Pasar 2-3, main berikutnya/)).toBeVisible();
  expect(Math.abs((await feet(page)) - before)).toBeLessThan(2);
  await expect(async () => {
    await page.clock.runFor(50);
    await expect(walking(page)).toHaveCount(1, { timeout: 100 });
  }).toPass();
  await page.clock.runFor(6000);
  await expect(walking(page)).toHaveCount(0);
  await expect(hand(page)).toBeVisible();
  expect(await feet(page)).toBeGreaterThan(before + 60);
});

test("the badge of the market is in the village", async ({ page }) => {
  await passStageOf(page, MARKET, "2-4", [...WORLDS[0]!, "2-1", "2-2", "2-3"]);
  await expect(page.getByRole("heading", { name: "Jagoan Pasar!" })).toBeVisible();
  await expect(page.locator('.village-picture img[src*="pasar"]')).toBeVisible();
});

for (const [world, first, next, others, title, picture] of [
  [
    { name: "Toko Roti", region: "Dunia 3: Toko Roti", serve: serveBread },
    "3-1",
    /^Toko Roti 3-2, main berikutnya/,
    ["3-2", "3-3", "3-4"],
    "Jagoan Toko Roti!",
    "bakery",
  ],
  [
    { name: "Minimarket", region: "Dunia 4: Minimarket", serve: serveBasket },
    "4-1",
    /^Minimarket 4-2, main berikutnya/,
    ["4-2", "4-3", "4-4"],
    "Jagoan Minimarket!",
    "minimarket",
  ],
] as const) {
  const older = WORLDS.slice(0, Number(first[0]) - 1).flat();

  test(`on the ${picture} map the child walks to the next stage too`, async ({ page }) => {
    const before = await passStageOf(page, world, first, older);
    await expect(button(page, next)).toBeVisible();
    await expect(page.locator(".map-village")).toBeVisible();
    expect(Math.abs((await feet(page)) - before)).toBeLessThan(2);
    await expect(async () => {
      await page.clock.runFor(50);
      await expect(walking(page)).toHaveCount(1, { timeout: 100 });
    }).toPass();
    await page.clock.runFor(6000);
    await expect(walking(page)).toHaveCount(0);
    await expect(hand(page)).toBeVisible();
    expect(await feet(page)).toBeGreaterThan(before + 60);
  });

  test(`the badge of the ${picture} is in the village`, async ({ page }) => {
    // With every star of the bakery, Main leads on to the minimarket.
    await passStageOf(page, world, first, [...older, ...others], true);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.locator(`.village-picture img[src*="${picture}"]`)).toBeVisible();
  });
}
