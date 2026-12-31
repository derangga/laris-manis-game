// From a finished market into the bakery.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, packBoxes, serveBread, tapWhenReady, typeTotal } from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const region = (page: Page, name: string) => page.getByRole("region", { name });

const earned = (stars: number) => ({ stars, gold: false });
// 2-4 is passed, and the market has 3 stars and those of 2-1.
async function start(page: Page, first: number, bakery: Array<string> = []) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: {
      "1-1": earned(3),
      "1-2": earned(1),
      "1-3": earned(1),
      "1-4": earned(1),
      "2-1": earned(first),
      "2-2": earned(1),
      "2-3": earned(1),
      "2-4": earned(1),
      ...Object.fromEntries(bakery.map((stage) => [stage, earned(1)])),
    },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["bakery", "wedding"],
  });
  // Once, so a reload keeps what was played.
  await page.addInitScript((value) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "yes");
      localStorage.setItem("larismanis.save", value);
    }
  }, save);
  await page.goto("/");
  await tap(page, "Main");
}

test("Toko Roti leads to 3-1, and Main to the bakery after a star there", async ({ page }) => {
  // The same customers each run: the seed of a shift is random.
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  // 6 stars open the bakery, and Main leads straight to it.
  await start(page, 3);
  await expect(region(page, "Dunia 3: Toko Roti")).toBeFocused();
  await tap(page, "Kembali ke Dunia 2");
  await tap(page, "Buka Toko Roti");
  await expect(region(page, "Dunia 3: Toko Roti")).toBeFocused();
  await tap(page, "Toko Roti 3-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  // The two that pass 3-1. The first is guided.
  await serveBread(page);
  await serveBread(page);
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
  await tap(page, "Lanjut");
  const passed = button(page, "Toko Roti 3-1, sudah lulus, 1 bintang");
  await expect(passed).toBeVisible();

  await page.reload();
  await tap(page, "Main");
  await expect(passed).toBeVisible();
  await expect(page.getByRole("img", { name: "1 dari 12 bintang" })).toBeVisible();
});

test("3-3 packs boxes of 10, then adds them up", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  await start(page, 3, ["3-1", "3-2"]);
  await tap(page, "Toko Roti 3-3, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  const boxes = await packBoxes(page);
  await page.getByRole("button", { name: /, lihat harga satu$/ }).tap();
  const group = page.getByRole("button", { name: /, harga satu \d+$/ });
  const [, count, price] = (await group.getAttribute("aria-label"))!.match(
    /^(\d+) .*harga satu (\d+)$/,
  )!;
  const full = boxes * 10 * Number(price);
  const loose = (Number(count) - boxes * 10) * Number(price);
  for (const sum of loose > 0 ? [full, loose, full + loose] : [full]) {
    await typeTotal(page, sum);
    await page.clock.runFor(1000);
  }
  await expect(page.getByRole("button", { name: /^Ambil uang \d+$/ })).toBeVisible();
});

// 9 x 3 is five rows in her first column, the tallest help that she draws.
test("Nenek's five rows stay under the top bar", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  await page.setViewportSize({ width: 640, height: 360 });
  await start(page, 3, ["3-1"]);
  await tap(page, "Toko Roti 3-2, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  await page.getByRole("button", { name: /, lihat harga satu$/ }).tap();
  for (let wrong = 0; wrong < 3; wrong++) {
    await typeTotal(page, 1);
    await page.clock.runFor(1500);
  }
  const rows = page.locator(".lm-times-col").first().locator(".lm-times-row");
  await expect(rows).toHaveCount(5);
  const bar = (await page.locator(".lm-top").boundingBox())!;
  expect((await rows.first().boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
});

test("3-4 ends with the finished cake", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  await start(page, 3, ["3-1", "3-2", "3-3"]);
  await tap(page, "Toko Roti 3-4, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  const cake = (tiers: number) => page.getByText(`Kue pernikahan, ${tiers} dari 3 tingkat`);
  await expect(cake(0)).toBeAttached();
  for (let served = 1; served <= 3; served++) {
    await serveBread(page);
    await expect(cake(served)).toBeAttached();
  }
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
});

test("with 5 market stars the bakery stays closed", async ({ page }) => {
  await start(page, 2);
  await expect(region(page, "Dunia 2: Pasar")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Toko Roti masih terkunci/ })).toBeVisible();
  await expect(button(page, "Buka Toko Roti")).toHaveCount(0);
});

test.describe("when the bakery cannot be downloaded", () => {
  // A worker would answer before the page's routes do.
  test.use({ serviceWorkers: "block" });

  test("Nenek's card leaves the child on the map, with Worlds 1 and 2", async ({ page }) => {
    await page.route(/\/assets\/bakery-[^/]*\.js$/, (route) => route.abort());
    await start(page, 3);
    const card = page.getByRole("dialog", { name: /^Internetnya putus/ });
    await expect(card).toBeVisible();
    await tap(page, "Peta");
    await expect(region(page, "Dunia 1: Warung")).toBeVisible();
    await tap(page, "Buka Pasar");
    await tap(page, "Buka Toko Roti");
    await expect(card).toBeVisible();
    await tap(page, "Peta");
    await expect(region(page, "Dunia 2: Pasar")).toBeVisible();
  });
});

test("Nenek guides the first customer of 3-1, until the stage has a star", async ({ page }) => {
  await start(page, 3);
  await tap(page, "Toko Roti 3-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  const line = page.getByText(/^Ada \d+\. Harga satunya berapa\? Ketuk\.$/);
  await expect(line).toBeVisible();
  await serveBread(page);
  await serveBread(page);
  await endShift(page);
  await tap(page, "Lanjut");
  await tap(page, "Toko Roti 3-1, sudah lulus, 1 bintang");
  await tap(page, "Mulai");
  await expect(page.getByRole("button", { name: /, lihat harga satu$/ })).toBeVisible();
  await expect(line).toHaveCount(0);
});
