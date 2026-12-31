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
  await expect(page.getByRole("img", { name: "Bagian 1 dari 6" })).toBeVisible();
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

test.describe("while a shop downloads", () => {
  // A worker would answer before the page's routes do.
  test.use({ serviceWorkers: "block" });

  const earned = { stars: 3, gold: false };
  // The stages of the first worlds passed, so that the title leads to the world after them.
  async function openGame(page: Page, passed: ReadonlyArray<string>) {
    const save = JSON.stringify({
      version: 1,
      player: "tala",
      progress: Object.fromEntries(passed.map((id) => [id, earned])),
      failsInARow: {},
      settings: { timer: true, sound: false, music: false },
      profileId: null,
      seen: ["market", "hypermarket", "grandopening"],
    });
    await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
    await page.goto("/");
  }
  const worlds = (last: number) =>
    Array.from({ length: last }, (_, at) => at + 1).flatMap((world) =>
      [1, 2, 3, 4].map((at) => `${world}-${at}`),
    );
  const note = (page: Page) =>
    page.getByRole("status").filter({ hasText: "Sebentar, tokonya disiapkan dulu." });
  // Holds back the files of `url` until the call of what it returns.
  async function holdBack(page: Page, url: RegExp) {
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(url, async (route) => {
      await held;
      await route.continue();
    });
    return release;
  }
  const shift = (page: Page) => page.locator(".shift");

  test("Mulai tapped again and again starts nothing new, and the shift comes with the model", async ({
    page,
  }) => {
    const files = /\/market(-people)?-[\w-]{8}\.glb$/;
    const release = await holdBack(page, files);
    const asked: Array<string> = [];
    page.on("request", (request) => {
      if (files.test(request.url())) {
        asked.push(request.url());
      }
    });
    await openGame(page, [...worlds(1), "2-1"]);
    await tap(page, "Main");
    await page.clock.runFor(5000);
    await tap(page, /^Pasar 2-2, /);
    // From here the time only passes when the test says so.
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
    await tap(page, "Mulai");
    await page.clock.runFor(1000);
    await expect(note(page)).toBeVisible();
    await note(page).evaluate((element) => element.setAttribute("data-first", ""));

    await page.clock.runFor(1000);
    await button(page, "Mulai").tap();
    await page.clock.runFor(1500);
    // The same note, so a screen reader hears it once.
    await expect(note(page)).toHaveAttribute("data-first", "");
    await button(page, "Mulai").tap();
    await page.clock.runFor(2000);
    await expect(note(page)).toHaveAttribute("data-first", "");
    await expect(shift(page)).toHaveCount(0);
    release();
    await expect(shift(page)).toBeVisible();
    await expect(note(page)).toHaveCount(0);
    // One download of each of the two files, for three taps.
    expect(asked).toHaveLength(2);
  });

  test("a closed stage card calls off what Mulai asked for twice", async ({ page }) => {
    const release = await holdBack(page, /\/hypermarket(-people)?-[\w-]{8}\.glb$/);
    await openGame(page, worlds(4));
    await tap(page, "Main");
    await tap(page, /^Hypermarket 5-1, /);
    await tap(page, "Mulai");
    await page.clock.runFor(1000);
    await expect(note(page)).toBeVisible();
    await button(page, "Mulai").tap();
    await tap(page, "Tutup");
    await expect(note(page)).toHaveCount(0);

    const model = page.waitForResponse(/\/hypermarket-[\w-]{8}\.glb$/);
    release();
    await (await model).finished();
    // The models are read after that, in real time.
    await page.waitForTimeout(2000);
    await page.clock.runFor(1000);
    await expect(shift(page)).toHaveCount(0);
    await tap(page, /^Hypermarket 5-1, /);
    await tap(page, "Mulai");
    await expect(shift(page)).toBeVisible();
  });

  test("a download that hangs, once given up, keeps no message away", async ({ page }) => {
    await holdBack(page, /\/hypermarket(-people)?-[\w-]{8}\.glb$/);
    await openGame(page, worlds(4));
    await tap(page, "Main");
    await tap(page, /^Hypermarket 5-1, /);
    await tap(page, "Mulai");
    await page.clock.runFor(1000);
    await expect(note(page)).toBeVisible();
    await tap(page, "Tutup");
    await page.clock.fastForward("30:00");
    await expect(card(page, REST)).toBeVisible();
  });

  test("Main tapped twice goes on to the map of a later world", async ({ page }) => {
    const release = await holdBack(page, /\/assets\/market-[\w-]{8}\.js$/);
    await openGame(page, worlds(1));
    await tap(page, "Main");
    await page.clock.runFor(1000);
    await expect(note(page)).toBeVisible();
    await note(page).evaluate((element) => element.setAttribute("data-first", ""));
    await button(page, "Main").tap();
    await page.clock.runFor(1000);
    await expect(note(page)).toHaveAttribute("data-first", "");

    release();
    await expect(page.getByRole("region", { name: "Dunia 2: Pasar" })).toBeVisible();
    await expect(note(page)).toHaveCount(0);
  });

  test("without the files of World 1, Nenek offers to try again", async ({ page }) => {
    const files = /\/village(-people)?-[\w-]{8}\.glb$/;
    await page.route(files, (route) => route.abort());
    await openGame(page, ["1-1"]);
    await tap(page, "Main");
    await tap(page, /^Warung 1-2, /);
    await tap(page, "Mulai");
    const trouble = card(page, /^Internetnya putus\. Yuk, coba lagi\.$/);
    await expect(trouble).toBeVisible();
    await expect(button(page, "Peta")).toBeVisible();

    await page.unroute(files);
    await tap(page, "Coba lagi");
    await expect(shift(page)).toBeVisible();
    // The browser names each file it could not download.
    errors = errors.filter((error) => !error.startsWith("Failed to load resource"));
  });
});
