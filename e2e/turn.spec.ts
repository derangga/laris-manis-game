import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { serveCustomer, tapWhenReady } from "./play";

const LANDSCAPE = { width: 844, height: 390 };
const PORTRAIT = { width: 390, height: 844 };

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
  // Real fullscreen would stop the window from being resized. This one only counts the asks.
  await page.addInitScript(() => {
    const asked = { fullscreen: 0 };
    Object.assign(window, { asked });
    Element.prototype.requestFullscreen = () => {
      asked.fullscreen++;
      return Promise.resolve();
    };
  });
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string) => tapWhenReady(page, button(page, name));
const turnScreen = (page: Page) => page.getByRole("dialog", { name: "Putar HP-mu untuk main" });
const upright = async (page: Page) => {
  await page.setViewportSize(PORTRAIT);
  await expect(turnScreen(page)).toBeVisible();
};
const sideways = async (page: Page) => {
  await page.setViewportSize(LANDSCAPE);
  await expect(turnScreen(page)).toHaveCount(0);
};
const fullscreenAsks = (page: Page) =>
  page.evaluate(() => (window as unknown as { asked: { fullscreen: number } }).asked.fullscreen);
// The turn-phone screen is on top, and the focus cannot leave it.
const covers = async (page: Page) => {
  // While the loading screen is up, nothing under it takes the focus anyway. As it leaves, WebKit's
  // focus() on a button under the dialog can drop the focus to the page.
  await expect(page.locator("#loading")).toHaveCount(0);
  return page.evaluate(() => {
    const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2)!.closest(".turn");
    const outside = [...document.querySelectorAll("button")].filter((b) => !b.closest(".turn"));
    for (const other of outside) {
      other.focus();
    }
    return !!top && !!document.activeElement!.closest(".turn");
  });
};

test("portrait covers the title and an open dialog, and keeps what is under it", async ({
  page,
}) => {
  await page.setViewportSize(PORTRAIT);
  await page.goto("/");
  await expect(turnScreen(page)).toBeVisible();
  expect(await covers(page)).toBe(true);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(turnScreen(page)).toBeVisible();
  await turnScreen(page).getByRole("button", { name: "Main" }).waitFor();
  await page.clock.runFor(700);
  await turnScreen(page).getByRole("button", { name: "Main" }).tap();
  expect(await fullscreenAsks(page)).toBe(1);
  await sideways(page);
  // And the one of the title, for a player who turned the phone first.
  await tap(page, "Main");
  expect(await fullscreenAsks(page)).toBe(2);
  await page.reload();

  await tap(page, "Pengaturan");
  const settings = page.getByRole("dialog", { name: "Pengaturan" });
  await expect(settings).toBeVisible();
  await upright(page);
  expect(await covers(page)).toBe(true);
  await sideways(page);
  await expect(settings).toBeVisible();
});

test.describe("on a computer", () => {
  test.use({ hasTouch: false });

  test("nothing asks for fullscreen, and a narrow window is asked to be wider", async ({
    page,
  }) => {
    const widen = page.getByRole("dialog", { name: "Lebarkan jendela untuk main" });
    await page.setViewportSize(PORTRAIT);
    await page.goto("/");
    await expect(widen).toBeVisible();
    expect(await covers(page)).toBe(true);
    await expect(widen.getByRole("button")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(widen).toBeVisible();

    await page.setViewportSize(LANDSCAPE);
    await expect(widen).toHaveCount(0);
    await page.clock.runFor(700);
    await button(page, "Main").click();
    await expect(button(page, "Lewati")).toBeVisible();
    expect(await fullscreenAsks(page)).toBe(0);
  });
});

// From an empty save to the first customer of 1-1, with its clock running.
async function startShift(page: Page) {
  await page.goto("/");
  await tap(page, "Main");
  await tap(page, "Lewati");
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
  await tap(page, "Warung 1-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

const count = (page: Page) => page.locator(".shift-count");

test("a result that comes while the phone is upright gets the focus", async ({ page }) => {
  await startShift(page);
  await serveCustomer(page);
  await page.clock.fastForward("03:00");
  await upright(page);
  await page.clock.runFor(8000);
  await sideways(page);
  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
  await expect(page.locator(":focus")).toHaveAttribute("tabindex", "-1");
});

test("a turned phone costs no patience and no time", async ({ page }) => {
  await startShift(page);
  // The guided customer has no clock. The one after has both a clock and patience.
  await page.clock.runFor(5000);
  await serveCustomer(page);
  await page.clock.runFor(5000);
  const look = async () => ({
    clock: await page.getByLabel(/^Sisa waktu/).getAttribute("aria-label"),
    patience: await page.locator(".lm-meter-fill").getAttribute("style"),
  });

  await upright(page);
  expect(await covers(page)).toBe(true);
  const before = await look();
  await page.clock.runFor(60_000);
  expect(await look()).toEqual(before);
  await expect(page.locator(".shift-pause")).toHaveCount(0);

  // From here only runFor moves the clock, so a slow machine does not miss a count.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000);
  await sideways(page);
  await expect(count(page)).toHaveText("3");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // A turn during the countdown starts it again.
  await page.clock.runFor(900);
  await expect(count(page)).toHaveText("2");
  await upright(page);
  await page.clock.runFor(10_000);
  await expect(count(page)).toHaveCount(0);
  await sideways(page);
  await expect(count(page)).toHaveText("3");
  await page.clock.runFor(2500);
  await expect(count(page)).toHaveCount(0);

  // Paused by hand, it stays paused.
  const pause = page.getByRole("dialog", { name: "Istirahat dulu" });
  await page.locator(".lm-pause").tap();
  await expect(pause).toBeVisible();
  await upright(page);
  expect(await covers(page)).toBe(true);
  await sideways(page);
  await expect(pause).toBeVisible();
  await expect(count(page)).toHaveCount(0);

  // Lanjut and a page that hides in the same frame.
  await page.clock.runFor(700);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    [...document.querySelectorAll("button")].find((b) => b.textContent === "Lanjut")!.click();
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(pause).toHaveCount(0);
  await expect(count(page)).toHaveCount(0);
  await page.evaluate(() => {
    delete (document as { visibilityState?: string }).visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(count(page)).toHaveText("3");
});
