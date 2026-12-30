// The story before the first stage, and the choice of a child, in the look of the village.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { passShift, tapWhenReady } from "./play";

// Before the page loads, or tapWhenReady() starts its time again, and the title takes the first tap
// for one that came too soon.
test.beforeEach(({ page }) => page.clock.install());

const tap = (page: Page, name: string) =>
  tapWhenReady(page, page.getByRole("button", { name, exact: true }));
const pictures = (page: Page) =>
  page.locator(".village-picture:not([hidden]) img, .choose-shop, .choose-child img");

// Every picture on the screen is in.
const drawn = (page: Page) =>
  expect
    .poll(() =>
      pictures(page).evaluateAll((all: Array<HTMLImageElement>) =>
        all.every((image) => image.naturalWidth > 0),
      ),
    )
    .toBe(true);

// The words and the sum that reach past the window or cover the eyes of someone.
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: Array<string> = [];
    const eyes = [...document.querySelectorAll(".village-picture:not([hidden]) .shut-eyes")].map(
      (element) => element.getBoundingClientRect(),
    );
    if (eyes.length < 2) {
      found.push("no eyes");
    }
    for (const element of document.querySelectorAll(
      ".opening-sign, .opening-bubble, .opening-sum",
    )) {
      const { left, top, right, bottom } = element.getBoundingClientRect();
      if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) {
        found.push(`${element.textContent} is outside the window`);
      }
      if (eyes.some((e) => e.left < right && e.right > left && e.top < bottom && e.bottom > top)) {
        found.push(`${element.textContent} covers a face`);
      }
    }
    return found;
  });

for (const viewport of [
  { width: 640, height: 360 },
  { width: 844, height: 390 },
  { width: 936, height: 390 },
  // Chrome on an Android phone, with its address bar.
  { width: 844, height: 291 },
  { width: 1024, height: 768 },
]) {
  test.describe(`at ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });

    test("the story and the choice are in the village, and no words cover a face", async ({
      page,
    }) => {
      await page.goto("/");
      await tap(page, "Main");
      for (let line = 1; line <= 6; line++) {
        await expect(page.getByRole("img", { name: `Bagian ${line} dari 6` })).toBeVisible();
        await expect(pictures(page)).toHaveCount(1);
        await drawn(page);
        expect(await faults(page)).toEqual([]);
        await tap(page, "Lanjut");
      }
      await expect(pictures(page)).toHaveCount(3);
      await drawn(page);
      await tap(page, "Tala");
      await expect(page.locator('.choose-child img[src*="tala-chosen"]')).toBeVisible();
      await tap(page, "Pilih Tala");
      await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
    });
  });
}

test("a double tap goes on by one line, which a screen reader hears once", async ({ page }) => {
  await page.goto("/");
  await tap(page, "Main");
  const heard = page.locator(".opening .lm-heard");
  await heard.evaluate((words) => {
    new MutationObserver((records) => {
      const changes = records.reduce(
        (sum, record) => sum + (record.type === "characterData" ? 1 : record.addedNodes.length),
        0,
      );
      words.dataset["changes"] = `${Number(words.dataset["changes"] ?? 0) + changes}`;
    }).observe(words, { childList: true, characterData: true, subtree: true });
  });
  for (let line = 2; line <= 6; line++) {
    await page.clock.runFor(700);
    // Only a new element is read also when its words are the ones before.
    await heard.locator("span").evaluate((words) => (words.dataset["before"] = ""));
    await page
      .getByRole("button", { name: "Lanjut", exact: true })
      .evaluate((button: HTMLButtonElement) => {
        button.click();
        button.click();
      });
    await expect(page.getByRole("img", { name: `Bagian ${line} dari 6` })).toBeVisible();
    await expect(heard.locator("span:not([data-before])")).toHaveCount(1);
    await expect(heard.locator("span")).toHaveCount(1);
    await expect(heard).toHaveAttribute("data-changes", `${line - 1}`);
  }
  await expect(page.getByRole("button", { name: "Lewati" })).toBeHidden();
  // The second tap must not take back the way to the choice.
  await page.clock.runFor(700);
  await page
    .getByRole("button", { name: "Lanjut", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.click();
      button.click();
    });
  await expect(page.getByRole("button", { name: "Tala", exact: true })).toBeVisible();
});

test("Bimo offers to help before the aprons, and only Nenek thinks of her sum", async ({
  page,
}) => {
  await page.goto("/");
  await tap(page, "Main");
  const heard = page.locator(".opening .lm-heard");
  const sum = page.locator(".opening-sum");
  const said = [
    "Hore, libur sekolah!",
    "Sudah 40 tahun,",
    "Aduh, ramai sekali!",
    "Kami bantu, ya, Nek!",
    "Tenang, Nenek bisa",
    "Ini celemek buat kalian.",
  ];
  for (const [at, words] of said.entries()) {
    await expect(heard).toContainText(words);
    // The five parts of "3+2=5", at the counter with Nenek's own line.
    await expect(sum).toHaveCount(at === 4 ? 5 : 0);
    await tap(page, "Lanjut");
  }
});

test("Bimo and Tala stand at the warung at the second line, also after a quick tap", async ({
  page,
}) => {
  await page.goto("/");
  await tap(page, "Main");
  await expect(page.locator(".coming-ready .coming-bimo")).toBeAttached();
  await tap(page, "Lanjut");
  // Sooner than the walk of 3 seconds could end by itself.
  for (const who of ["bimo", "tala"]) {
    await expect(page.locator(`.coming-there-${who}`)).toBeVisible({ timeout: 1000 });
    await expect(page.locator(`.coming-${who}`)).toBeHidden();
  }
});

test("Bimo and Tala walk to the warung and stay there", async ({ page }) => {
  await page.goto("/");
  await tap(page, "Main");
  for (const who of ["bimo", "tala"]) {
    const walks = page.locator(`.coming-ready .coming-${who}`);
    const stands = page.locator(`.coming-there-${who}`);
    await expect(walks).toBeAttached();
    await expect(stands).toBeVisible();
    await expect(walks).toBeHidden();
  }
});

test("Bimo waits outside the picture, walks in and does not go back", async ({ page }) => {
  await page.goto("/");
  await tap(page, "Main");
  const lefts = await page.locator(".coming-ready .coming-bimo").evaluate(async (one) => {
    const [walk] = one.getAnimations();
    const found: Array<number> = [];
    walk?.pause();
    for (const time of [0, 500, 1000, 1500, 2000, 2500, 3000, 4000]) {
      walk!.currentTime = time;
      found.push(Math.round(one.getBoundingClientRect().left));
    }
    return found;
  });
  expect(lefts[0]).toBeLessThan(-100);
  expect(lefts).toEqual(lefts.toSorted((a, b) => a - b));
  expect(lefts.at(-1)).toBeGreaterThan(200);
});

test("Bimo walks, stops and waves with a new picture 60 times per second", async ({ page }) => {
  await page.goto("/");
  await tap(page, "Main");
  const { perSecond, same } = await page
    .locator(".coming-ready .coming-bimo")
    .evaluate(async (one) => {
      const walks = one.getAnimations();
      const effect = walks[0]!.effect!;
      // The last keyframe only holds the one before it.
      const count = (effect as KeyframeEffect).getKeyframes().length - 1;
      const perPicture = Number(effect.getTiming().duration) / count;
      const shown: Array<string | undefined> = [];
      for (let i = 0; i < count; i += 1) {
        for (const walk of walks) {
          walk.pause();
          walk.currentTime = i * perPicture;
        }
        await new Promise(requestAnimationFrame);
        shown.push(one.querySelector("canvas")!.dataset.picture);
      }
      return {
        perSecond: 1000 / perPicture,
        same: shown.filter((it, i) => it === shown[i - 1]).length,
      };
    });
  expect(perSecond).toBeCloseTo(60);
  // Only as the wave starts and ends, where the hand is slow.
  expect(same).toBeLessThan(8);
});

test("with reduced motion Bimo and Tala stand at the warung at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await tap(page, "Main");
  for (const who of ["bimo", "tala"]) {
    await expect(page.locator(`.coming-there-${who}`)).toBeVisible();
    await expect(page.locator(`.coming-${who}`)).toBeHidden();
  }
});

test("without its pictures the story can still be read and passed", async ({ page }) => {
  await page.route(/\.webp$/, (route) => route.abort());
  await page.goto("/");
  await tap(page, "Main");
  await expect(page.locator(".opening-sign")).toContainText("libur sekolah!");
  await tap(page, "Lewati");
  await tap(page, "Bimo");
  await tap(page, "Pilih Bimo");
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
});

test("the badge of World 1 is in the village, and so is the face on the map", async ({ page }) => {
  const THREE = { stars: 3, gold: false };
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": THREE, "1-2": THREE, "1-3": THREE },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto("/");
  await tap(page, "Main");
  await expect(page.locator(".map-face-tala")).toBeVisible();
  await tapWhenReady(page, page.getByRole("button", { name: /^Warung 1-4, / }));
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  await passShift(page);
  await tap(page, "Lanjut");
  await expect(page.getByRole("heading", { name: "Jagoan Warung!" })).toBeVisible();
  await expect(page.locator('.village-picture img[src*="warung"]')).toBeVisible();
});
