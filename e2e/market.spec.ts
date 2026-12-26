// From a finished World 1 into the market.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { checkPrices, endShift, tapWhenReady, typeTotal } from "./play";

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
// 1-4 is passed, and World 1 has 4 stars and those of 1-1.
async function start(page: Page, first: number) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": earned(first), "1-2": earned(1), "1-3": earned(1), "1-4": earned(1) },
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

// Where the hand is, then the guide's line, at each step of the drawer. The tip of the finger is
// never on a slot, whatever the size of the screen.
async function guided(page: Page, line: string) {
  await expect(page.getByText(line)).toBeVisible();
  const hand = page.locator(".shift-hand");
  await expect(hand).toHaveCount(1);
  const sizes = [
    [640, 360],
    [667, 331],
    [1024, 768],
    [844, 390],
  ] as const;
  // Main went to fullscreen, where Chrome takes no other size.
  await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.clock.runFor(100);
    const onSlot = await page.evaluate(() => {
      const scale = document.querySelector(".lm-screen")!.getBoundingClientRect();
      const unit = scale.width / document.querySelector<HTMLElement>(".lm-screen")!.offsetWidth;
      const box = document.querySelector(".shift-hand")!.getBoundingClientRect();
      // The tip is where the margins of .shift-hand put it.
      const x = box.left + 14.5 * unit;
      const y = box.top + 3 * unit;
      return [...document.querySelectorAll(".change-slot")].some((slot) => {
        const { left, right, top, bottom } = slot.getBoundingClientRect();
        return x >= left && x <= right && y >= top && y <= bottom;
      });
    });
    expect(onSlot, `${line} at ${width} x ${height}`).toBe(false);
    // Nor do her words lie on the money, in the drawer or on the tray.
    const covered = await page.evaluate(() => {
      const words = document.querySelector(".shift-guide")!.getBoundingClientRect();
      return [...document.querySelectorAll(".change-slot, .change-tray, .lm-key")].filter((one) => {
        const box = one.getBoundingClientRect();
        return (
          words.left < box.right &&
          box.left < words.right &&
          words.top < box.bottom &&
          box.top < words.bottom
        );
      }).length;
    });
    expect(covered, `her words at ${width} x ${height}`).toBe(0);
  }
}

// One customer of the market: the total, the note, and the change from the drawer. `guide` is for
// the first one of a stage without a star.
async function serve(page: Page, { guide = false } = {}) {
  const served = page.getByLabel(/pelanggan terlayani$/);
  const before = Number.parseInt((await served.getAttribute("aria-label"))!);
  const total = await checkPrices(page);
  await typeTotal(page, total);
  const note = button(page, /^Ambil uang \d+$/);
  const paid = Number((await note.getAttribute("aria-label"))!.match(/\d+$/)![0]);
  await note.tap();
  await page.clock.runFor(1500);
  const drawer = page.getByRole("button", { name: /^Ambil \d+/ });
  await expect(drawer.first()).toBeVisible();
  const values = (await drawer.evaluateAll((all) => all.map((one) => one.ariaLabel ?? "")))
    .map((name) => Number(name.match(/\d+/)![0]))
    .toSorted((a, b) => b - a);
  let left = paid - total;
  const pick = async (value: number) => {
    await button(page, new RegExp(`^Ambil ${value}(,|$)`)).tap();
  };
  const clock = page.getByLabel(/^Sisa waktu /);
  if (guide) {
    // Long past the shift and the patience of one who is not guided.
    await page.clock.runFor(150_000);
    await expect(clock).toHaveAccessibleName("Sisa waktu 2:00");
    await guided(page, "Uangnya lebih. Ambil kembaliannya di laci, ya.");
    await pick(1);
    await guided(page, "Hitung uangnya di sini. Mau ganti? Ketuk Hapus.");
    await button(page, "Hapus uang terakhir").tap();
    await expect(page.getByText("Uangnya lebih.")).toBeVisible();
    // Coin by coin, as Oke is only pointed at from the second one on.
    expect(left).toBeGreaterThan(1);
    for (; left > 0; left -= 1) {
      await pick(1);
    }
  }
  for (const value of values) {
    for (; left >= value; left -= value) {
      await pick(value);
    }
  }
  if (guide) {
    await guided(page, "Sudah pas? Ketuk Oke.");
    await expect(clock).toHaveAccessibleName("Sisa waktu 2:00");
  }
  await button(page, "Oke, beri kembalian").tap();
  await expect(served).toHaveAccessibleName(new RegExp(`^${before + 1} dari `));
  await page.clock.runFor(4000);
}

test("Pasar leads to 2-1, and Main to the market after a star there", async ({ page }) => {
  // The same customers each run: the seed of a shift is random.
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  // 6 stars open the market, and Main leads straight to it.
  await start(page, 3);
  await expect(region(page, "Dunia 2: Pasar")).toBeFocused();
  await tap(page, "Kembali ke Dunia 1");
  await tap(page, "Buka Pasar");
  await expect(region(page, "Dunia 2: Pasar")).toBeFocused();
  await tap(page, "Pasar 2-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  // The two that pass 2-1. The first is guided.
  await serve(page, { guide: true });
  await expect(page.getByText(/^Uangnya lebih|^Sudah pas/)).toHaveCount(0);
  await serve(page);
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
  await tap(page, "Lanjut");
  const passed = button(page, "Pasar 2-1, sudah lulus, 1 bintang");
  await expect(passed).toBeVisible();

  await page.reload();
  await tap(page, "Main");
  await expect(passed).toBeVisible();
  await expect(page.getByRole("img", { name: "1 dari 12 bintang" })).toBeVisible();
});

test("with 5 stars the market stays closed", async ({ page }) => {
  await start(page, 2);
  await expect(region(page, "Dunia 1: Warung")).toBeVisible();
  await expect(page.getByRole("img", { name: /^Pasar masih terkunci/ })).toBeVisible();
  await expect(button(page, "Buka Pasar")).toHaveCount(0);
});

test.describe("when the market cannot be downloaded", () => {
  // A worker would answer before the page's routes do.
  test.use({ serviceWorkers: "block" });

  test("Main shows Nenek's card over the World 1 map", async ({ page }) => {
    await page.route(/\/assets\/market-[^/]*\.js$/, (route) => route.abort());
    await start(page, 3);
    await expect(page.getByRole("dialog", { name: /^Internetnya putus/ })).toBeVisible();
    await tap(page, "Peta");
    await expect(region(page, "Dunia 1: Warung")).toBeVisible();
    await expect(button(page, "Buka Pasar")).toBeVisible();
  });
});
