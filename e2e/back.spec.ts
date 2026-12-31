// Back during a shift opens its pause. Anywhere else it leaves the game.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, newPlayer, serveCustomer, shiftToReport, tapWhenReady } from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  // The same customers each run: the seed of a shift is random.
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  await page.clock.install();
  // So that there is a page to leave the game for.
  await page.goto("about:blank");
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const pause = (page: Page) => page.getByRole("dialog", { name: "Istirahat dulu" });
const count = (page: Page) => page.locator(".shift-count");
const served = (page: Page) => page.getByLabel(/pelanggan terlayani$/);
const stage = (page: Page) => button(page, /^Warung 1-1, /);

// The game takes its entry away a moment after the shift left the screen.
const gone = (page: Page) =>
  expect.poll(() => page.evaluate((): unknown => history.state)).toBeNull();
const held = (page: Page) =>
  expect.poll(() => page.evaluate((): unknown => history.state)).toBe("shift");

async function leaves(page: Page) {
  await page.goBack();
  await expect(page).toHaveURL("about:blank");
}

// From an empty save to the first customer of 1-1.
async function startShift(page: Page) {
  await page.goto("/");
  await newPlayer(page, () => tap(page, "Lewati"));
  await expect(served(page)).toBeVisible();
}

// Back opens the card.
async function opens(page: Page) {
  await page.goBack();
  await expect(pause(page)).toBeVisible();
  await held(page);
}

// Back on the card goes on with the shift.
async function closes(page: Page) {
  await page.goBack();
  await expect(pause(page)).toHaveCount(0);
  await expect(count(page)).toBeVisible();
  await held(page);
  await page.clock.runFor(3000);
  await expect(count(page)).toHaveCount(0);
}

// The first customer of 1-1 is guided and has no clock, so one is served first.
async function runsOut(page: Page) {
  await serveCustomer(page);
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
}

async function toMap(page: Page) {
  await tap(page, "Peta");
  await expect(stage(page)).toBeVisible();
  await gone(page);
}

test("Back opens the pause, and Back again goes on, any number of times", async ({ page }) => {
  await startShift(page);
  await serveCustomer(page);
  for (let times = 0; times < 3; times++) {
    await opens(page);
    await closes(page);
  }
  await opens(page);
  await tap(page, "Lanjut");
  await page.clock.runFor(3000);
  await expect(served(page)).toHaveAccessibleName(/^1 dari /);
  // Also under the countdown.
  await opens(page);
  await page.goBack();
  await expect(count(page)).toBeVisible();
  await opens(page);
});

test("Peta takes the entry away, and Back leaves", async ({ page }) => {
  await startShift(page);
  await opens(page);
  await toMap(page);
  await leaves(page);
});

test("after Ulangi, Back opens the pause, and after Peta it leaves", async ({ page }) => {
  await startShift(page);
  await serveCustomer(page);
  await opens(page);
  await tap(page, "Ulangi");
  await expect(served(page)).toHaveAccessibleName(/^0 dari /);
  await page.clock.runFor(2000);
  await held(page);
  await expect(pause(page)).toHaveCount(0);
  await opens(page);
  await closes(page);
  await opens(page);
  await toMap(page);
  await leaves(page);
});

test("after a result, Back leaves", async ({ page }) => {
  await startShift(page);
  await serveCustomer(page);
  // The time runs out, and the clock of the page stands before the last goodbye is over.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 180_000);
  // In the last goodbye nothing is thrown away, and the result comes.
  await page.goBack();
  await held(page);
  await expect(pause(page)).toHaveCount(0);
  await page.clock.runFor(6000);
  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
  await gone(page);
  await leaves(page);
});

test("a second shift has its own entry", async ({ page }) => {
  await startShift(page);
  await runsOut(page);
  await tap(page, "Coba lagi");
  await expect(served(page)).toBeVisible();
  await opens(page);
  await toMap(page);
  await leaves(page);
});

test("Forward on the map leaves the map as it is", async ({ page }) => {
  await startShift(page);
  await opens(page);
  await toMap(page);
  await page.goForward();
  await gone(page);
  await expect(stage(page)).toBeVisible();
  await expect(served(page)).toHaveCount(0);
  await leaves(page);
});

test("a reload during a shift leaves no entry behind", async ({ page }) => {
  await startShift(page);
  await held(page);
  await page.reload();
  await expect(button(page, "Main")).toBeVisible();
  await gone(page);
  await expect(button(page, "Main")).toBeVisible();
  await leaves(page);
});

test("upright, Back does nothing, and turned again the shift goes on", async ({ page }) => {
  await startShift(page);
  await serveCustomer(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const turn = page.getByRole("dialog", { name: "Putar HP-mu untuk main" });
  await expect(turn).toBeVisible();
  await page.goBack();
  await held(page);
  await expect(pause(page)).toHaveCount(0);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(turn).toHaveCount(0);
  await expect(pause(page)).toHaveCount(0);
  await page.clock.runFor(3000);
  await expect(served(page)).toHaveAccessibleName(/^1 dari /);
  await opens(page);
  // Nor does it close the card behind the turn-phone screen.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(turn).toBeVisible();
  await page.goBack();
  await held(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(turn).toHaveCount(0);
  await expect(pause(page)).toBeVisible();
  await expect(count(page)).toHaveCount(0);
});

test("Back opens the pause of the profit report", async ({ page }) => {
  test.slow();
  const earned = (stars: number) => ({ stars, gold: false });
  const passed = ["1", "2", "3", "4", "5"].flatMap((world) =>
    ["1", "2", "3", "4"].map((at) => [`${world}-${at}`, earned(2)]),
  );
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: Object.fromEntries(passed),
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["hypermarket", "grandopening", "branches", "bandung", "jakarta"],
  });
  await page.addInitScript((value) => {
    // Not for about:blank, which keeps nothing.
    if (location.protocol.startsWith("http")) {
      localStorage.setItem("larismanis.save", value);
    }
  }, save);
  await page.goto("/");
  await tap(page, "Main");
  await tap(page, /^Bandung 6-1, main berikutnya/);
  await tap(page, "Mulai");
  await shiftToReport(page, 2);
  await opens(page);
  await page.goBack();
  await expect(pause(page)).toHaveCount(0);
  // The report goes on a moment after its card is gone.
  await expect(page.locator(".shift-still")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Pesanan terbesar" })).toBeVisible();
  await opens(page);
});
