// "Tanpa batas waktu" in the pause card can end the shift there and then. What the child earned stays,
// however they leave.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  checkPrices,
  serveBasket,
  serveBranch,
  serveCustomer,
  tapWhenReady,
  typeTotal,
} from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  // The same customers each run: the seed of a shift is random.
  await page.addInitScript(() => {
    Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
  });
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const served = (page: Page) => page.getByLabel(/pelanggan terlayani$/);

const earned = (stars: number) => ({ stars, gold: false });
const stagesOf = (worlds: ReadonlyArray<number>) =>
  Object.fromEntries(
    worlds.flatMap((world) => [1, 2, 3, 4].map((at) => [`${world}-${at}`, earned(2)])),
  );
const FULL = { stars: 3, gold: true };

// From a save with these stages to a map.
async function start(page: Page, progress: Record<string, ReturnType<typeof earned>>) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress,
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["market", "minimarket", "hypermarket", "grandopening", "branches", "bandung", "jakarta"],
  });
  await page.addInitScript((value) => {
    localStorage.setItem("larismanis.save", value);
  }, save);
  await page.goto("/");
  await tap(page, "Main");
}

async function open(page: Page, stage: RegExp) {
  await tap(page, stage);
  await tap(page, "Mulai");
  await expect(served(page)).toBeVisible();
}

const saved = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("larismanis.save")!) as {
        progress: Record<string, unknown>;
        failsInARow: Record<string, number>;
      },
  );

async function pause(page: Page) {
  await page.locator(".lm-pause").tap();
  await page.clock.runFor(800);
}

const noTimer = (page: Page) => page.getByRole("switch", { name: /^Tanpa batas waktu/ }).tap();

// 1-2, whose target is 4: 5 are served, and the pause comes in the goodbye of the sixth.
async function pauseAtSixth(page: Page) {
  await open(page, /^Warung 1-2, /);
  for (let count = 0; count < 5; count++) {
    await serveCustomer(page);
  }
  await typeTotal(page, await checkPrices(page));
  await button(page, "Ambil uang").tap();
  await page.clock.runFor(200);
  await pause(page);
}

// Waits until the customer at the counter has had enough. Their goodbye is still on the screen.
async function giveUp(page: Page) {
  await expect(async () => {
    await page.clock.runFor(1000);
    await expect(page.getByText("Maaf, lain kali saja, ya.")).toBeVisible({ timeout: 50 });
  }).toPass({ timeout: 80_000, intervals: [0] });
}

for (const leave of ["Peta", "Ulangi"]) {
  // The map has the stage's button, and a new shift has served nobody.
  const left = async (page: Page, stage: RegExp) => {
    await (leave === "Peta"
      ? expect(button(page, stage)).toBeVisible()
      : expect(served(page)).toHaveAccessibleName(/^0 dari /));
  };

  test(`"${leave}" after the timer goes off keeps the shift`, async ({ page }) => {
    await start(page, { "1-1": earned(1) });
    await pauseAtSixth(page);
    await noTimer(page);
    await tap(page, leave);
    await left(page, /^Warung 1-2, /);
    expect((await saved(page)).progress["1-2"]).toEqual(FULL);
  });

  test(`"${leave}" in the pause of a running shift saves nothing`, async ({ page }) => {
    await start(page, { "1-1": earned(1) });
    await pauseAtSixth(page);
    await tap(page, leave);
    await left(page, /^Warung 1-2, /);
    const { progress, failsInARow } = await saved(page);
    expect(progress["1-2"]).toBeUndefined();
    expect(failsInARow).toEqual({});
  });

  // Two queues. The fifth is the last one without a timer.
  test(`"${leave}" keeps a shift of two queues`, async ({ page }) => {
    test.slow();
    await start(page, {
      ...stagesOf([1, 2, 3]),
      "4-1": earned(2),
      "4-2": earned(2),
      "4-3": earned(1),
    });
    await open(page, /^Minimarket 4-3, /);
    const pick = async (side: string) => {
      // Until they have walked to the front.
      await page.clock.runFor(3000);
      await tap(page, new RegExp(`^Layani antrean ${side}`));
      await page.clock.runFor(1500);
    };
    for (const side of ["kanan", "kiri", "kanan", "kiri"]) {
      await pick(side);
      await serveBasket(page);
    }
    await pick("kanan");
    await giveUp(page);
    await pause(page);
    await noTimer(page);
    await tap(page, leave);
    await left(page, /^Minimarket 4-3, /);
    expect((await saved(page)).progress["4-3"]).toEqual(FULL);
  });

  test(`"${leave}" keeps a shift of a branch, without its report`, async ({ page }) => {
    test.slow();
    await start(page, { ...stagesOf([1, 2, 3, 4, 5]), "6-1": earned(1) });
    await open(page, /^Bandung 6-1, /);
    for (let count = 0; count < 4; count++) {
      await serveBranch(page);
    }
    await giveUp(page);
    await pause(page);
    await noTimer(page);
    await tap(page, leave);
    await left(page, /^Bandung 6-1, /);
    expect((await saved(page)).progress["6-1"]).toEqual(FULL);
  });

  test(`a badge earned comes after "${leave}"`, async ({ page }) => {
    // World 2 is open, so Main leads there.
    await start(page, { ...stagesOf([1]), "1-1": earned(3), "1-3": earned(3), "1-4": earned(3) });
    await tap(page, "Kembali ke Dunia 1");
    await pauseAtSixth(page);
    await noTimer(page);
    await tap(page, leave);
    await expect(page.getByRole("heading", { name: "Jagoan Warung!" })).toBeVisible();
  });
}

test("Lanjut after the timer goes off leads to the result", async ({ page }) => {
  await start(page, { "1-1": earned(1) });
  await pauseAtSixth(page);
  await noTimer(page);
  await tap(page, "Lanjut");
  await page.clock.runFor(8000);
  await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
  expect((await saved(page)).progress["1-2"]).toEqual(FULL);
});
