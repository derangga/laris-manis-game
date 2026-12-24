import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, passShift, serveCustomer, tapWhenReady } from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  // One clock for performance.now, animation frames and timers, so no test waits for a shift.
  await page.clock.install();
  await page.goto("/");
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));

// From the title of an empty save to the first customer of 1-1.
async function newPlayer(page: Page, story: () => Promise<void>) {
  await tap(page, "Main");
  await story();
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
  await tap(page, "Warung 1-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
}

test("a new child passes 1-1, and the save is kept", async ({ page }) => {
  await newPlayer(page, async () => {
    for (let picture = 1; picture <= 4; picture++) {
      await expect(page.getByRole("img", { name: `Gambar ${picture} dari 4` })).toBeVisible();
      await tap(page, "Lanjut");
    }
  });
  await passShift(page);

  await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
  await tap(page, "Lanjut");

  const passed = button(page, "Warung 1-1, sudah lulus, 3 bintang dan bintang emas");
  const next = button(page, "Warung 1-2, main berikutnya, belum ada bintang");
  await expect(passed).toBeEnabled();
  await expect(next).toBeEnabled();
  await expect(button(page, "Warung 1-3, masih terkunci")).toBeDisabled();

  await page.reload();
  await tap(page, "Main");
  await expect(button(page, "Ganti pemain. Sekarang Tala")).toBeVisible();
  await expect(passed).toBeEnabled();
  await expect(next).toBeEnabled();
});

test("a shift that runs out of time can be played again", async ({ page }) => {
  await newPlayer(page, () => tap(page, "Lewati"));
  // One customer is too few to pass. The clock starts when the guided one has left.
  await page.clock.runFor(5000);
  await expect(page.getByLabel("Sisa waktu 2:00")).toBeVisible();
  await serveCustomer(page, { slip: true });
  await endShift(page);

  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
  await tap(page, "Coba lagi");

  await expect(page.getByLabel("Sisa waktu 2:00")).toBeVisible();
  await serveCustomer(page);
  await expect(page.getByLabel(/^Sisa waktu 1:/)).toBeVisible();
});
