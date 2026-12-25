import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { checkPrices, newPlayer, serveCustomer, tapWhenReady, typeTotal } from "./play";

// The service worker would answer for the network, which these tests watch.
test.use({ serviceWorkers: "block" });

let errors: Array<string>;
let models: number;

test.beforeEach(async ({ page }) => {
  errors = [];
  models = 0;
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // The browser's own line for a request that a test fails on purpose.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  page.on("request", (request) => {
    if (request.url().endsWith(".glb")) {
      models++;
    }
  });
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

async function firstCustomer(page: Page) {
  await page.goto("/?look=3d");
  await newPlayer(page, () =>
    tapWhenReady(page, page.getByRole("button", { name: "Lewati", exact: true })),
  );
}

// Serves the customer after the guided one as far as the money they hold out.
async function toTheMoney(page: Page) {
  await serveCustomer(page);
  await typeTotal(page, await checkPrices(page));
  await expect(page.getByRole("button", { name: "Ambil uang" })).toBeVisible();
}

// The hand on the money of a customer without a guide is in the page only in 3D: in 2D the canvas
// draws it.
const handInPage = (page: Page) => page.locator(".shift-hand");

test("a customer is served in 3D, from the first tap to the goodbye", async ({ page }) => {
  // A runner without a graphics card draws every frame of the fake clock on its processor.
  test.slow();
  await firstCustomer(page);
  await toTheMoney(page);
  await expect(handInPage(page)).toBeVisible();
  expect(models).toBe(1);

  await page.getByRole("button", { name: "Ambil uang" }).tap();
  await expect(page.getByText("Terima kasih!")).toBeVisible();
  await expect(page.getByLabel("2 dari 4 pelanggan terlayani")).toBeVisible();
});

test("a model that does not download gives a shift in 2D", async ({ page }) => {
  await page.route("**/*.glb", (route) => route.abort());
  await firstCustomer(page);
  await toTheMoney(page);
  await expect(handInPage(page)).toHaveCount(0);
  expect(models).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Ambil uang" }).tap();
  await expect(page.getByLabel("2 dari 4 pelanggan terlayani")).toBeVisible();
});
