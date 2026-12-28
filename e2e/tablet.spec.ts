import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, passShift, serveBasket, serveBread, serveCustomer, tapWhenReady } from "./play";

const TABLETS = [
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
];
const UPRIGHT = [
  { width: 768, height: 1024 },
  { width: 820, height: 1180 },
];

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));

// What is wrong with the screen that is up: a button outside the window or under 48px, a scroll,
// or a number panel that is shorter than the screen.
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: Array<string> = [];
    const root = document.documentElement;
    if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight) {
      found.push("scrolls");
    }
    for (const element of document.querySelectorAll<HTMLElement>("button, a[href]")) {
      if (!element.checkVisibility()) {
        continue;
      }
      const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
      const name = element.getAttribute("aria-label") ?? element.textContent;
      if (left < -0.5 || top < -0.5 || right > innerWidth + 0.5 || bottom > innerHeight + 0.5) {
        found.push(`${name} is outside the window`);
      }
      if (Math.min(width, height) < 47.5) {
        found.push(`${name} is ${width} x ${height}`);
      }
    }
    const panel = document.querySelector(".lm-panel")?.getBoundingClientRect();
    if (panel && Math.abs(panel.height - innerHeight) > 1) {
      found.push(`panel is ${panel.height} high`);
    }
    return found;
  });
// Polled, because a dialog grows in.
const fits = (page: Page, screen: string) =>
  expect.poll(() => faults(page), { message: screen }).toEqual([]);

const earned = (stars: number) => ({ stars, gold: false });
const saved = (page: Page, save: string) =>
  page.addInitScript((save) => {
    if (sessionStorage.getItem("seeded")) {
      return;
    }
    sessionStorage.setItem("seeded", "yes");
    localStorage.setItem("larismanis.save", save);
  }, save);

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

for (const viewport of TABLETS) {
  test.describe(`at ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });

    test("the way from the title to a result fits", async ({ page }) => {
      await page.goto("/?look=2d");
      await expect(button(page, "Main")).toBeVisible();
      await fits(page, "title");
      await tap(page, "Pengaturan");
      await fits(page, "settings");
      await tap(page, "Tutup");
      await tap(page, "Main");
      for (let picture = 1; picture <= 6; picture++) {
        await expect(page.getByRole("img", { name: `Bagian ${picture} dari 6` })).toBeVisible();
        await fits(page, `opening ${picture}`);
        await tap(page, "Lanjut");
      }
      await tap(page, "Tala");
      await fits(page, "choosing");
      await tap(page, "Pilih Tala");
      await expect(button(page, /^Ganti pemain/)).toBeVisible();
      await fits(page, "new map");
      await tap(page, /^Warung 1-1/);
      await fits(page, "stage card");
      await tap(page, "Mulai");
      await expect(button(page, /^Lihat harga /).first()).toBeVisible();
      await fits(page, "guided customer");
      await serveCustomer(page, { slip: true });
      await expect(button(page, /^Lihat harga /).first()).toBeVisible();
      await fits(page, "queue");
      await tap(page, "Jeda");
      await fits(page, "pause");
      await tap(page, "Lanjut");
      await fits(page, "countdown");
      await page.clock.runFor(3000);
      await passShift(page);
      await expect(button(page, "Main lagi")).toBeVisible();
      await fits(page, "result");
    });

    test("five items, the badge and the map with every star fit", async ({ page }) => {
      await saved(
        page,
        JSON.stringify({
          version: 1,
          player: "bimo",
          progress: {
            "1-1": earned(3),
            "1-2": earned(3),
            "1-3": earned(3),
            "1-4": earned(2),
            "2-1": earned(3),
            "2-2": earned(3),
            "2-3": earned(3),
            "2-4": earned(3),
            "3-1": earned(3),
            "3-2": earned(3),
            "3-3": earned(3),
            "3-4": earned(3),
            "4-1": earned(3),
            "4-2": earned(3),
            "4-3": earned(3),
            "4-4": earned(3),
            "5-1": earned(3),
            "5-2": earned(3),
            "5-3": earned(3),
            "5-4": earned(3),
          },
          failsInARow: {},
          settings: { timer: true, sound: true, music: true },
          profileId: null,
        }),
      );
      await page.goto("/?look=2d");
      await tap(page, "Main");
      // The gate of the hypermarket is open, so Main leads there.
      await fits(page, "new hypermarket map");
      await tap(page, /^Segera buka/);
      await expect(page.locator(".map-says")).toBeInViewport({ ratio: 0.99 });
      await fits(page, "Nenek on the map");
      // The tap that sends Nenek away does nothing else.
      await page.clock.runFor(700);
      await page.getByText(/^Cabang di terminal/).tap();
      await tap(page, "Kembali ke Dunia 4");
      await fits(page, "minimarket map with every star");
      await tap(page, "Buka Hypermarket");
      await tap(page, "Kembali ke Dunia 4");
      await tap(page, "Kembali ke Dunia 3");
      await fits(page, "bakery map with every star");
      await tap(page, "Kembali ke Dunia 2");
      await fits(page, "market map with every star");
      await tap(page, "Kembali ke Dunia 1");
      await tap(page, /^Warung 1-4/);
      await tap(page, "Mulai");
      await expect(button(page, /^Lihat harga /)).toHaveCount(5);
      await fits(page, "five items");
      await passShift(page);
      await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
      await fits(page, "three stars");
      await tap(page, "Lanjut");
      await expect(page.getByRole("heading", { name: "Jagoan Warung!" })).toBeVisible();
      await fits(page, "badge");
      await tap(page, "Lanjut");
      await expect(button(page, "Buka Pasar")).toBeVisible();
      await fits(page, "map with every star");
    });

    test("the closed screen and Nenek's help fit", async ({ page }) => {
      await page.goto("/?look=2d");
      await tap(page, "Main");
      await tap(page, "Lewati");
      await tap(page, "Tala");
      await tap(page, "Pilih Tala");
      await tap(page, /^Warung 1-1/);
      await tap(page, "Mulai");
      // The clock starts when the guided customer has left.
      await page.clock.runFor(5000);
      await serveCustomer(page);
      await endShift(page);
      await expect(button(page, "Coba lagi")).toBeVisible();
      await fits(page, "closed");
      await tap(page, "Coba lagi");
      // Without a star the next shift is guided again.
      await page.clock.runFor(5000);
      await serveCustomer(page);
      await endShift(page);
      await tap(page, "Coba lagi");
      await expect(button(page, "Coba sendiri")).toBeVisible();
      await fits(page, "help");
    });

    test("the bakery's result, badge and closed screen fit", async ({ page }) => {
      await saved(
        page,
        JSON.stringify({
          version: 1,
          player: "bimo",
          progress: {
            "1-1": earned(3),
            "1-2": earned(3),
            "1-3": earned(1),
            "1-4": earned(1),
            "2-1": earned(3),
            "2-2": earned(3),
            "2-3": earned(1),
            "2-4": earned(1),
            "3-1": earned(2),
            "3-2": earned(3),
            "3-3": earned(3),
            "3-4": earned(3),
          },
          failsInARow: {},
          settings: { timer: true, sound: false, music: false },
          profileId: null,
          // With World 3 passed, Main leads to World 4. Its scene has its own tests, in scene.spec.ts.
          seen: ["minimarket"],
        }),
      );
      await page.goto("/?look=2d");
      await tap(page, "Main");
      // 3-4 is passed with every star, so Main leads on to the minimarket.
      await tap(page, "Kembali ke Dunia 3");
      await tap(page, /^Toko Roti 3-1,/);
      await tap(page, "Mulai");
      for (let i = 0; i < 4; i++) {
        await serveBread(page);
      }
      await endShift(page);
      await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
      await fits(page, "bakery result");
      await tap(page, "Lanjut");
      await expect(page.getByRole("heading", { name: "Jagoan Toko Roti!" })).toBeVisible();
      await fits(page, "bakery badge");
      await tap(page, "Lanjut");
      await tap(page, /^Toko Roti 3-1,/);
      await tap(page, "Mulai");
      await serveBread(page);
      await endShift(page);
      await expect(button(page, "Coba lagi")).toBeVisible();
      await fits(page, "bakery closed");
      await tap(page, "Peta");
      await tap(page, /^Toko Roti 3-4,/);
      await tap(page, "Mulai");
      await expect(button(page, /^Loyang isi /).first()).toBeVisible();
      await fits(page, "wedding trays");
    });

    test("the minimarket's result, badge and closed screen fit", async ({ page }) => {
      const earlier = ["1", "2", "3"].flatMap((world) =>
        [1, 2, 3, 4].map((stage) => [`${world}-${stage}`, earned(3)]),
      );
      await saved(
        page,
        JSON.stringify({
          version: 1,
          player: "bimo",
          progress: {
            ...Object.fromEntries(earlier),
            "4-1": earned(2),
            "4-2": earned(3),
            "4-3": earned(3),
            "4-4": earned(3),
          },
          failsInARow: {},
          settings: { timer: true, sound: false, music: false },
          profileId: null,
          // The scene of World 5 has its own tests, in scene.spec.ts.
          seen: ["hypermarket"],
        }),
      );
      await page.goto("/?look=2d");
      await tap(page, "Main");
      // With every stage passed, Main leads on to the hypermarket.
      await tap(page, "Kembali ke Dunia 4");
      await tap(page, /^Minimarket 4-1,/);
      await tap(page, "Mulai");
      for (let i = 0; i < 3; i++) {
        await serveBasket(page);
      }
      await endShift(page);
      await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
      await fits(page, "minimarket result");
      await tap(page, "Lanjut");
      await expect(page.getByRole("heading", { name: "Jagoan Minimarket!" })).toBeVisible();
      await fits(page, "minimarket badge");
      await tap(page, "Lanjut");
      await tap(page, /^Minimarket 4-1,/);
      await tap(page, "Mulai");
      await serveBasket(page);
      await endShift(page);
      await expect(button(page, "Coba lagi")).toBeVisible();
      await fits(page, "minimarket closed");
    });

    test("a message card fits", async ({ page }) => {
      await saved(page, "broken");
      await page.goto("/?look=2d");
      await expect(button(page, "Oke")).toBeVisible();
      await fits(page, "message card");
    });
  });
}

for (const viewport of UPRIGHT) {
  test.describe(`upright at ${viewport.width} x ${viewport.height}`, () => {
    test.use({ viewport });

    test("the turn-phone screen fits", async ({ page }) => {
      await page.goto("/?look=2d");
      await expect(page.getByRole("dialog", { name: "Putar HP-mu untuk main" })).toBeVisible();
      await expect(page.locator(".turn button")).toBeVisible();
      await fits(page, "turn the phone");
    });
  });
}
