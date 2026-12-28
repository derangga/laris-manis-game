// From a finished bakery into the minimarket.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, serveBasket, tapWhenReady } from "./play";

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
// A save with 3 stars from 3-2 to 3-4, and `first` from 3-1.
async function start(page: Page, first: number) {
  const before = ["1", "2"].flatMap((world) =>
    [1, 2, 3, 4].map((stage) => [`${world}-${stage}`, earned(2)]),
  );
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: {
      ...Object.fromEntries(before),
      "3-1": earned(first),
      "3-2": earned(1),
      "3-3": earned(1),
      "3-4": earned(1),
    },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    // The scene before the map has its own tests, in scene.spec.ts.
    seen: ["minimarket"],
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

test("Minimarket leads to 4-1, and Main there after a star", async ({ page }) => {
  // The same customers each run: the seed of a shift is random.
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  // 6 stars open the minimarket, and Main leads straight to it.
  await start(page, 3);
  await expect(region(page, "Dunia 4: Minimarket")).toBeFocused();
  await tap(page, "Kembali ke Dunia 3");
  await tap(page, "Buka Minimarket");
  await expect(region(page, "Dunia 4: Minimarket")).toBeFocused();
  await tap(page, "Minimarket 4-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  // With no star yet, Nenek guides the first customer.
  const line = page.getByText("Ketuk barangnya. Tit! Harganya muncul.");
  await page.clock.runFor(1000);
  await expect(line).toBeVisible();
  // The two that pass 4-1.
  await serveBasket(page);
  await serveBasket(page);
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
  await tap(page, "Lanjut");
  const passed = button(page, "Minimarket 4-1, sudah lulus, 1 bintang");
  await expect(passed).toBeVisible();
  await tap(page, "Minimarket 4-1, sudah lulus, 1 bintang");
  await tap(page, "Mulai");
  await page.clock.runFor(1000);
  await expect(button(page, /^Pindai /).first()).toBeVisible();
  await expect(line).toHaveCount(0);

  await page.reload();
  await tap(page, "Main");
  await expect(passed).toBeVisible();
  await expect(button(page, /^Minimarket 4-2, main berikutnya/)).toBeVisible();
  await expect(page.getByRole("img", { name: "1 dari 12 bintang" })).toBeVisible();
  await tap(page, "Kembali ke Dunia 3");
  await expect(region(page, "Dunia 3: Toko Roti")).toBeFocused();
});

test("with 5 bakery stars the minimarket stays closed", async ({ page }) => {
  await start(page, 2);
  await expect(region(page, "Dunia 3: Toko Roti")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Minimarket masih terkunci/ })).toBeVisible();
  await expect(button(page, "Buka Minimarket")).toHaveCount(0);
});

test.describe("when the minimarket cannot be downloaded", () => {
  // A worker would answer before the page's routes do.
  test.use({ serviceWorkers: "block" });

  test("Nenek's card leaves the child on the map", async ({ page }) => {
    await page.route(/\/assets\/minimarket-[^/]*\.js$/, (route) => route.abort());
    await start(page, 3);
    const card = page.getByRole("dialog", { name: /^Internetnya putus/ });
    await expect(card).toBeVisible();
    await tap(page, "Peta");
    await expect(region(page, "Dunia 1: Warung")).toBeVisible();
  });
});
