// From a finished hypermarket into the branches, which are only 3D.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, shiftToReport, solveReport, tapWhenReady } from "./play";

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
const region = (page: Page, name: string) => page.getByRole("region", { name });
const branches = (page: Page) => region(page, "Dunia 6: Cabang");

const earned = (stars: number) => ({ stars, gold: false });
const stagesOf = (worlds: ReadonlyArray<number>, stars: number) =>
  Object.fromEntries(
    worlds.flatMap((world) => [1, 2, 3, 4].map((at) => [`${world}-${at}`, earned(stars)])),
  );

// Worlds 1 to 4 passed, and `more`.
async function start(page: Page, more: Record<string, ReturnType<typeof earned>>) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { ...stagesOf([1, 2, 3, 4], 2), ...more },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["hypermarket", "grandopening", "branches", "bandung", "jakarta"],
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

const saved = (page: Page) =>
  page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("larismanis.save")!) as {
        progress: Record<string, unknown>;
        failsInARow: Record<string, number>;
      },
  );

// 6 stars and a passed 5-4.
const SIX = { "5-1": earned(3), "5-2": earned(1), "5-3": earned(1), "5-4": earned(1) };
const FIVE = stagesOf([5], 3);

async function playToReport(page: Page, stage: RegExp, customers: number) {
  await tap(page, stage);
  await tap(page, "Mulai");
  await shiftToReport(page, customers);
}

test("Cabang leads to 6-1, through the report and the ticket, and its stars stay", async ({
  page,
}) => {
  test.slow();
  await start(page, SIX);
  await expect(branches(page)).toBeFocused();
  await tap(page, "Kembali ke Dunia 5");
  await tap(page, "Buka Cabang");
  await expect(branches(page)).toBeFocused();
  await playToReport(page, /^Bandung 6-1, main berikutnya/, 2);
  await solveReport(page);
  await expect(page.getByRole("img", { name: "Tiket ke Yogyakarta" })).toBeVisible();
  await tapWhenReady(page, page.locator(".report-next button"));
  await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
  await tap(page, "Lanjut");
  const passed = button(page, "Bandung 6-1, sudah lulus, 1 bintang");
  await expect(passed).toBeVisible();

  await page.reload();
  await tap(page, "Main");
  await expect(passed).toBeVisible();
  await expect(button(page, /^Yogyakarta 6-2, main berikutnya/)).toBeVisible();
  await expect(page.getByRole("img", { name: "1 dari 12 bintang" })).toBeVisible();
});

for (const [state, more] of [
  ["with 5 hypermarket stars", { ...SIX, "5-1": earned(2) }],
  ["without 5-4", { "5-1": earned(3), "5-2": earned(3) }],
] as const) {
  test(`${state} the branches stay closed`, async ({ page }) => {
    await start(page, more);
    await expect(region(page, "Dunia 5: Hypermarket")).toBeVisible();
    await expect(page.getByRole("img", { name: /^Cabang masih terkunci/ })).toBeVisible();
    await expect(button(page, "Buka Cabang")).toHaveCount(0);
  });
}

test("a reload during the report keeps the shift", async ({ page }) => {
  test.slow();
  await start(page, FIVE);
  await playToReport(page, /^Bandung 6-1, main berikutnya/, 2);
  await page.reload();
  await tap(page, "Main");
  await expect(button(page, "Bandung 6-1, sudah lulus, 1 bintang")).toBeVisible();
  await expect(page.getByRole("img", { name: "1 dari 12 bintang" })).toBeVisible();
  expect((await saved(page)).failsInARow["6-1"]).toBe(0);
});

// 6-1 to 6-3 passed with 3 stars, and no star on 6-4.
const BEFORE_HOME = { ...FIVE, "6-1": earned(3), "6-2": earned(3), "6-3": earned(3) };
const PULANG = "Pulang, lihat akhir cerita lagi";
const pulang = (page: Page) => button(page, PULANG);
const ending = (page: Page) => page.getByRole("img", { name: "Bagian 1 dari 12" });
const scene = (page: Page) => page.locator(".opening");

// Passes 6-4, through the report, to its result. 2 customers earn one star, 3 earn three.
async function passHome(page: Page, customers: number) {
  await playToReport(page, /^Jakarta 6-4, /, customers);
  await solveReport(page);
  await tapWhenReady(page, page.locator(".report-next button"));
  await expect(button(page, "Main lagi")).toBeVisible();
}

// Real time, for the ending to open if it wrongly did: the page's own timers are stopped.
async function noEnding(page: Page) {
  await page.waitForTimeout(1000);
  await expect(branches(page)).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
}

test("the first pass of 6-4 with one star plays the ending once", async ({ page }) => {
  test.slow();
  await start(page, BEFORE_HOME);
  await expect(page.getByRole("img", { name: /^Pulang .*Lulus 6-4 dulu/ })).toBeVisible();
  await passHome(page, 2);
  await tap(page, "Lanjut");
  await expect(ending(page)).toBeVisible();
  await tap(page, "Lewati");
  await expect(branches(page)).toBeFocused();
  await expect(pulang(page)).toBeVisible();

  await passHome(page, 2);
  await tap(page, "Lanjut");
  await noEnding(page);
});

test("a failed 6-4 plays no ending", async ({ page }) => {
  await start(page, BEFORE_HOME);
  await tap(page, /^Jakarta 6-4, /);
  await tap(page, "Mulai");
  await expect(page.locator(".shift-solid")).toBeVisible();
  await endShift(page);
  await endShift(page);
  await tap(page, "Peta");
  await noEnding(page);
  await expect(pulang(page)).toHaveCount(0);
});

test("a badge of the same shift comes before the ending", async ({ page }) => {
  test.slow();
  await start(page, BEFORE_HOME);
  await passHome(page, 3);
  await tap(page, "Lanjut");
  await expect(page.getByRole("heading", { name: "Jagoan Cabang!" })).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  await tap(page, "Lanjut");
  await expect(ending(page)).toBeVisible();
});

test("Main lagi keeps the ending for when the child leaves", async ({ page }) => {
  test.slow();
  await start(page, BEFORE_HOME);
  await passHome(page, 2);
  await tap(page, "Main lagi");
  await expect(page.locator(".shift-solid")).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  await tap(page, "Jeda");
  await tap(page, "Peta");
  await expect(ending(page)).toBeVisible();
});

test("a reload during the ending keeps the star and Pulang", async ({ page }) => {
  test.slow();
  await start(page, BEFORE_HOME);
  await passHome(page, 2);
  await tap(page, "Lanjut");
  await expect(ending(page)).toBeVisible();
  await page.reload();
  await tap(page, "Main");
  await expect(button(page, "Jakarta 6-4, sudah lulus, 1 bintang")).toBeVisible();
  await expect(scene(page)).toHaveCount(0);
  await tap(page, PULANG);
  await expect(ending(page)).toBeVisible();
});

test.describe("the ending with a download that fails", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  // Aborts the chunks that have all of `words`, and counts them.
  async function lose(page: Page, ...words: Array<string>) {
    const lost = { count: 0 };
    await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      if (words.every((word) => code.includes(word))) {
        lost.count++;
        return route.abort();
      }
      return route.fulfill({ response });
    });
    return lost;
  }

  test("leaves the child on the map", async ({ page }) => {
    test.slow();
    const lost = await lose(page, "scene-ending-1", "name:`ending`");
    await start(page, BEFORE_HOME);
    await passHome(page, 2);
    await tap(page, "Lanjut");
    await noEnding(page);
    expect(lost.count).toBeGreaterThan(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(pulang(page)).toBeVisible();
  });

  test("of the badge still leads to the ending", async ({ page }) => {
    test.slow();
    const lost = await lose(page, "badge-board");
    await start(page, BEFORE_HOME);
    await passHome(page, 3);
    await tap(page, "Lanjut");
    await expect(ending(page)).toBeVisible();
    expect(lost.count).toBeGreaterThan(0);
  });

  test("does not come after a later shift, once a tap gave up a slow badge", async ({ page }) => {
    test.slow();
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let asked = 0;
    await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      if ((await response.text()).includes("badge-board")) {
        asked++;
        await held;
      }
      await route.fulfill({ response });
    });
    await start(page, BEFORE_HOME);
    await passHome(page, 3);
    await tap(page, "Lanjut");
    await page.getByRole("img", { name: "12 dari 12 bintang" }).click();
    release();
    await noEnding(page);
    expect(asked).toBeGreaterThan(0);

    await tap(page, /^Bandung 6-1, /);
    await tap(page, "Mulai");
    await expect(page.locator(".shift-solid")).toBeVisible();
    await endShift(page);
    await endShift(page);
    await tap(page, "Peta");
    await noEnding(page);
  });
});

for (const leave of ["Ulangi", "Peta"]) {
  test(`the badge earned in 6-4 comes after "${leave}" in the report's pause`, async ({ page }) => {
    test.slow();
    await start(page, { ...FIVE, ...stagesOf([6], 3), "6-4": earned(2) });
    // 6-4 was passed before, so the way home is open and no ending plays by itself.
    await expect(pulang(page)).toBeVisible();
    await playToReport(page, /^Jakarta 6-4, sudah lulus/, 3);
    await tap(page, "Jeda");
    await tap(page, leave);
    await expect(page.getByRole("heading", { name: "Jagoan Cabang!" })).toBeVisible();
    await tap(page, "Lanjut");
    await expect(page.getByRole("img", { name: "Lencana Jagoan Cabang" })).toBeVisible();
    await expect(page.getByRole("img", { name: "12 dari 12 bintang" })).toBeVisible();
    await noEnding(page);
  });
}

test.describe("when a branch cannot open", () => {
  // A worker would answer before the page's routes do.
  test.use({ serviceWorkers: "block" });

  const open = async (page: Page) => {
    await start(page, FIVE);
    await expect(branches(page)).toBeVisible();
    await tap(page, /^Bandung 6-1, /);
    await tap(page, "Mulai");
  };
  const nothingSaved = async (page: Page) => {
    await expect(branches(page)).toBeVisible();
    const { progress, failsInARow } = await saved(page);
    expect(progress["6-1"]).toBeUndefined();
    expect(failsInARow).toEqual({});
  };

  test("a slow download says that the branch is on its way", async ({ page }) => {
    // Never answered.
    await page.route(/\/bandung-[\w-]{8}\.glb$/, () => {});
    await open(page);
    await page.clock.runFor(1000);
    await expect(page.getByText("Sebentar, tokonya disiapkan dulu.")).toBeVisible();
    await nothingSaved(page);
  });

  test("without internet Nenek's card comes", async ({ page }) => {
    await page.route(/\/bandung-[\w-]{8}\.glb$/, (route) => route.abort());
    await open(page);
    await expect(
      page.getByRole("dialog", { name: /^Internetnya putus\. Kamu masih bisa main di toko lain/ }),
    ).toBeVisible();
    await tap(page, "Peta");
    await nothingSaved(page);
  });

  test("without WebGL2 the card says that the pictures cannot come", async ({ page }) => {
    await page.addInitScript(() => Reflect.deleteProperty(window, "WebGL2RenderingContext"));
    await open(page);
    await expect(
      page.getByRole("dialog", { name: /^Gambarnya belum bisa muncul di sini\./ }),
    ).toBeVisible();
    await tap(page, "Oke");
    await nothingSaved(page);
  });
});
