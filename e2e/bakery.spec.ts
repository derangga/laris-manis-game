// From a finished market into the bakery.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, serveBread, tapWhenReady } from "./play";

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
async function start(page: Page, first: number) {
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
    },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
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
