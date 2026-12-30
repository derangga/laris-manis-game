// From a finished minimarket into the hypermarket, which is only 3D.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, serveDeal, tapWhenReady, typeTotal } from "./play";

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

// The last customer of a shift is patient for longer than one jump, so it takes two.
async function closeShift(page: Page) {
  await endShift(page);
  await endShift(page);
}

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const region = (page: Page, name: string) => page.getByRole("region", { name });
const gate = (page: Page, name: RegExp) => page.getByRole("img", { name });

const earned = (stars: number) => ({ stars, gold: false });
const stagesOf = (worlds: ReadonlyArray<number>, stars: number) =>
  Object.fromEntries(
    worlds.flatMap((world) => [1, 2, 3, 4].map((at) => [`${world}-${at}`, earned(stars)])),
  );
// Worlds 1 to 3 passed, and `more`.
async function start(page: Page, more: Record<string, ReturnType<typeof earned>>, address = "/") {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { ...stagesOf([1, 2, 3], 2), ...more },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    // The scenes of Worlds 5 and 6 have their own tests, in scene.spec.ts.
    seen: ["hypermarket", "grandopening", "branches"],
  });
  // Once, so a reload keeps what was played.
  await page.addInitScript((value) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "yes");
      localStorage.setItem("larismanis.save", value);
    }
  }, save);
  await page.goto(address);
  await tap(page, "Main");
}

// 6 stars and a passed 4-4.
const SIX = { "4-1": earned(3), "4-2": earned(1), "4-3": earned(1), "4-4": earned(1) };

test("Hypermarket leads to 5-1, and its stars survive a reload", async ({ page }) => {
  test.slow();
  await start(page, SIX);
  await expect(region(page, "Dunia 5: Hypermarket")).toBeFocused();
  await tap(page, "Kembali ke Dunia 4");
  await tap(page, "Buka Hypermarket");
  await expect(region(page, "Dunia 5: Hypermarket")).toBeFocused();
  await tap(page, "Hypermarket 5-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  await expect(page.locator(".shift-solid")).toBeVisible();
  // The two that pass 5-1.
  await serveDeal(page);
  await serveDeal(page);
  await closeShift(page);
  await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
  await expect(page.getByText("Hypermarket 5-1", { exact: true })).toBeVisible();
  await expect(page.locator(".village canvas")).toBeVisible();
  await tap(page, "Lanjut");
  const passed = button(page, "Hypermarket 5-1, sudah lulus, 1 bintang");
  await expect(passed).toBeVisible();

  await page.reload();
  await tap(page, "Main");
  await expect(passed).toBeVisible();
  await expect(button(page, /^Hypermarket 5-2, main berikutnya/)).toBeVisible();
  await expect(page.getByRole("img", { name: "1 dari 12 bintang" })).toBeVisible();
});

test("5-2 shows what is free, asks for pieces, and takes their price as well", async ({ page }) => {
  await start(page, { ...stagesOf([4], 3), "5-1": earned(2) });
  await tap(page, /^Hypermarket 5-2, main berikutnya/);
  await tap(page, "Mulai");
  const scan = page.getByRole("button", { name: /^Pindai \d+ / });
  await expect(scan).toBeVisible();
  await expect(page.getByText("Gratis", { exact: true })).toHaveCount(0);
  await scan.tap();
  const bundle = page.getByRole("button", { name: /harga satu \d+, \d+ gratis$/ });
  const [count = 0, price = 0, free = 0] = (await bundle.getAttribute("aria-label"))!
    .match(/\d+/g)!
    .map(Number);
  await expect(page.getByText("Gratis", { exact: true })).toHaveCount(free);
  await expect(page.getByText(`${free} gratis. Bayar berapa buah?`)).toBeVisible();

  // Without the discount it is not right, and the customer says what to type.
  await typeTotal(page, count * price);
  await expect(page.getByText("Hmm, bayar berapa buah?")).toBeVisible();
  const paid = (count - free) * price;
  await typeTotal(page, paid);
  await expect(page.getByText(`${paid} + ? =`)).toBeVisible();
});

test("with 5 minimarket stars, or without 4-4, the hypermarket stays closed", async ({ page }) => {
  await start(page, { ...SIX, "4-1": earned(2) });
  await expect(region(page, "Dunia 4: Minimarket")).toBeVisible();
  await expect(gate(page, /^Hypermarket masih terkunci\. Butuh 6 bintang/)).toBeVisible();
  await expect(button(page, "Buka Hypermarket")).toHaveCount(0);
});

test("without 4-4 the gate asks for it", async ({ page }) => {
  await start(page, { "4-1": earned(3), "4-2": earned(3) });
  await expect(gate(page, /^Hypermarket masih terkunci\. Lulus 4-4 dulu/)).toBeVisible();
});

for (const [state, more, name] of [
  ["locked", {}, /^Cabang masih terkunci\. Butuh 6 bintang/],
  ["waiting for the boss", { "5-1": earned(3), "5-2": earned(3) }, /^Cabang .*Lulus 5-4 dulu/],
] as const) {
  test(`the gate to the branches is ${state}`, async ({ page }) => {
    await start(page, { ...stagesOf([4], 3), ...more });
    await expect(region(page, "Dunia 5: Hypermarket")).toBeVisible();
    await expect(gate(page, name)).toBeVisible();
  });
}

test("the open gate to the branches leads to World 6", async ({ page }) => {
  await start(page, stagesOf([4, 5], 3));
  await expect(region(page, "Dunia 6: Cabang")).toBeFocused();
  await tap(page, "Kembali ke Dunia 5");
  await tap(page, "Buka Cabang");
  await expect(region(page, "Dunia 6: Cabang")).toBeFocused();
});

test("the address of 2D still has the hypermarket in 3D, and its badge", async ({ page }) => {
  test.slow();
  const five = { ...stagesOf([5], 3), "5-1": earned(2) };
  await start(page, { ...stagesOf([4], 3), ...five }, "/?look=2d");
  // All of World 5 is passed, so Main leads to the branches.
  await tap(page, "Kembali ke Dunia 5");
  await tap(page, "Hypermarket 5-1, sudah lulus, 2 bintang");
  await tap(page, "Mulai");
  await expect(page.locator(".shift-solid")).toBeVisible();
  // The three that reach the target of 5-1.
  for (let count = 0; count < 3; count++) {
    await serveDeal(page);
  }
  await closeShift(page);
  await tap(page, "Lanjut");
  await expect(page.getByRole("heading", { name: "Jagoan Hypermarket!" })).toBeVisible();
  await expect(page.locator('.village-picture img[src*="hypermarket"]')).toBeVisible();
});

// What is wrong with the end of a shift: a part off the screen, two parts on each other, or a button
// under 48px. The stars lie on the board's top edge on purpose.
const faults = (page: Page, parts: Record<string, string>) =>
  page.evaluate((parts) => {
    const found: Array<string> = [];
    const boxes = Object.entries(parts).map(([name, selector]) => {
      const element = document.querySelector(selector);
      return [name, element?.getBoundingClientRect()] as const;
    });
    for (const [at, [name, box]] of boxes.entries()) {
      if (!box?.width) {
        found.push(`${name} is not there`);
        continue;
      }
      // The buttons and the sign lean a little, so half a pixel is no fault.
      if (box.left < -0.5 || box.top < -0.5 || box.right > innerWidth + 0.5) {
        found.push(`${name} is off the screen`);
      }
      if (box.bottom > innerHeight + 0.5) {
        found.push(`${name} is below the screen`);
      }
      for (const [other, next] of boxes.slice(at + 1)) {
        if (
          next &&
          name !== "stars" &&
          other !== "stars" &&
          Math.min(box.right, next.right) - Math.max(box.left, next.left) > 0.5 &&
          Math.min(box.bottom, next.bottom) - Math.max(box.top, next.top) > 0.5
        ) {
          found.push(`${name} is on ${other}`);
        }
      }
    }
    for (const button of document.querySelectorAll(".result-buttons button")) {
      const { width, height } = button.getBoundingClientRect();
      if (Math.min(width, height) < 47.5) {
        found.push(`a button is ${width} x ${height}`);
      }
    }
    return found;
  }, parts);
// Polled, because the screen comes in.
const fits = (page: Page, parts: Record<string, string>) =>
  expect.poll(() => faults(page, parts)).toEqual([]);

const END = {
  board: ".result-board",
  jar: '[aria-label^="Celengan"]',
  first: ".result-buttons button:first-child",
  second: ".result-buttons button:last-child",
};

for (const viewport of [
  { width: 640, height: 360 },
  { width: 844, height: 390 },
  { width: 1024, height: 768 },
]) {
  test.describe(`at ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });

    test("the map of the hypermarket has all its buttons on the screen", async ({ page }) => {
      await start(page, stagesOf([4, 5], 3));
      await tap(page, "Kembali ke Dunia 5");
      await expect(region(page, "Dunia 5: Hypermarket")).toBeVisible();
      const buttons = await page.getByRole("button").all();
      // Back, the child, settings, four stages and the gate.
      expect(buttons).toHaveLength(8);
      for (const one of buttons) {
        await expect(one).toBeInViewport({ ratio: 0.99 });
      }
    });

    test("the result and the closed shop of the hypermarket fit", async ({ page }) => {
      test.slow();
      // 5-1 is passed, so nobody guides.
      await start(page, { ...stagesOf([4], 3), "5-1": earned(2) });
      await tap(page, "Hypermarket 5-1, sudah lulus, 2 bintang");
      await tap(page, "Mulai");
      // The two that pass 5-1.
      await serveDeal(page);
      await serveDeal(page);
      await closeShift(page);
      await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
      await fits(page, { ...END, stars: ".result-stars" });
      await tap(page, "Main lagi");
      await closeShift(page);
      await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
      await fits(page, { ...END, sign: ".result-closed-sign" });
    });
  });
}
