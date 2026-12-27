import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, serveCustomer, tapWhenReady } from "./play";

const CANNOT_SAVE = /^Bintangmu belum bisa disimpan/;
const DAMAGED = /^Aduh, catatan bintangnya rusak/;
const REST = /^Warungnya istirahat dulu/;

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const card = (page: Page, text: RegExp) => page.getByRole("dialog", { name: text });
const stage = /^Warung 1-1, /;

// From the title of an empty save to the map.
async function toMap(page: Page) {
  await tap(page, "Main");
  await tap(page, "Lewati");
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
}

async function startShift(page: Page) {
  await tap(page, stage);
  await tap(page, "Mulai");
}

// The first 1-1 is guided, and its clock starts only when the first customer has left.
async function loseShift(page: Page) {
  await page.clock.runFor(5000);
  await serveCustomer(page);
  await endShift(page);
}

test("with storage blocked, it says once on the map that stars cannot be saved", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto("/?look=2d");
  await toMap(page);

  await expect(card(page, CANNOT_SAVE)).toBeVisible();
  await tap(page, "Oke");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Play goes on, and the next map is quiet.
  await startShift(page);
  await loseShift(page);
  await tap(page, "Peta");
  await expect(button(page, stage)).toBeVisible();
  await page.clock.runFor(2000);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a damaged save is told on the title, and the opening plays", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("larismanis.save", "{broken"));
  await page.goto("/?look=2d");

  await expect(card(page, DAMAGED)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await tap(page, "Main");
  await expect(page.getByRole("img", { name: "Gambar 1 dari 4" })).toBeVisible();
});

test("30 minutes that end in a shift are told on the map, after it", async ({ page }) => {
  await page.goto("/?look=2d");
  await toMap(page);
  await startShift(page);
  await page.clock.fastForward("30:00");
  await loseShift(page);
  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await tap(page, "Peta");
  await expect(card(page, REST)).toBeVisible();
  await tap(page, "Oke");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // It counts from 0 again.
  await page.clock.fastForward("29:00");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.clock.fastForward("01:00");
  await expect(card(page, REST)).toBeVisible();
});
