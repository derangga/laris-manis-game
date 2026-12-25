import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, serveCustomer, tapWhenReady } from "./play";

// The service worker would answer for the network, which these tests watch.
test.use({ serviceWorkers: "block" });

let errors: Array<string>;
let models: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  models = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // The browser's own line for a request that a test fails on purpose.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  page.on("request", (request) => {
    const [model] = request.url().match(/[a-z]+(?=-[\w-]+\.glb$)/) ?? [];
    if (model) {
      models.push(model);
    }
  });
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

// Stages 1-1 to 1-3 are passed. Opens a stage from the map.
async function open(page: Page, stage: RegExp) {
  const passed = { stars: 3, gold: false };
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": passed, "1-2": passed, "1-3": passed },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto("/?look=village");
  await tapWhenReady(page, page.getByRole("button", { name: "Main", exact: true }));
  await tapWhenReady(page, page.getByRole("button", { name: stage }));
  await tapWhenReady(page, page.getByRole("button", { name: "Mulai", exact: true }));
}

// The hand on the money is in the page only in 3D: in 2D the canvas draws it.
const handInPage = (page: Page) => page.locator(".shift-hand");
const served = (page: Page, count: number) =>
  page.getByLabel(`${count} dari 4 pelanggan terlayani`);

test("stage 1-2 is played in the village, from the first customer to the result", async ({
  page,
}) => {
  // A runner without a graphics card draws every frame of the fake clock on its processor.
  test.slow();
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  expect(models).toEqual(["village"]);
  // The second one gets a wrong total first.
  for (const slip of [false, true, false, false]) {
    await serveCustomer(page, { slip });
  }
  await expect(served(page, 4)).toBeVisible();
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
});

test("an order of five items is served in the village", async ({ page }) => {
  await open(page, /^Warung 1-4/);
  await serveCustomer(page);
  await expect(page.getByLabel("1 dari 3 pelanggan terlayani")).toBeVisible();
  expect(models).toEqual(["village"]);
});

test("the other stages stay 2D there", async ({ page }) => {
  await open(page, /^Warung 1-1/);
  await expect(served(page, 0)).toBeVisible();
  expect(models).toEqual([]);
});

test("a village that does not download gives a shift in 2D", async ({ page }) => {
  await page.route("**/*.glb", (route) => route.abort());
  await open(page, /^Warung 1-2/);
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  await expect(handInPage(page)).toHaveCount(0);
  expect(models).toContain("village");
});
