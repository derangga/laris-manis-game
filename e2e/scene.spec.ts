// The scenes of the story between two worlds. Each plays by itself once.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  endShift,
  passShift,
  serveBread,
  serveMarket,
  shiftToReport,
  solveReport,
  tapWhenReady,
} from "./play";

// Before the page loads, or tapWhenReady() starts its time again, and the title takes the first tap
// for one that came too soon.
test.beforeEach(({ page }) => page.clock.install());
// A route that still reads a chunk as the test ends must not fail it.
test.afterEach(({ page }) => page.unrouteAll({ behavior: "ignoreErrors" }));

const tap = (page: Page, name: string | RegExp) =>
  tapWhenReady(page, page.getByRole("button", { name, exact: true }));
const region = (page: Page, name: string) => page.getByRole("region", { name });
const market = (page: Page) => region(page, "Dunia 2: Pasar");
const line = (page: Page, at: number, of = 6) =>
  page.getByRole("img", { name: `Bagian ${at} dari ${of}` });

const TWO = { stars: 2, gold: false };
// 1-4 is passed, and World 1 has 8 stars.
const PASSED = { "1-1": TWO, "1-2": TWO, "1-3": TWO, "1-4": TWO };
const SETTINGS = { timer: true, sound: false, music: false };

// Once, so a reload keeps what was played.
async function start(page: Page, progress: Record<string, typeof TWO> = PASSED) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress,
    failsInARow: {},
    settings: SETTINGS,
    profileId: null,
  });
  await page.addInitScript((value) => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "yes");
      localStorage.setItem("larismanis.save", value);
    }
  }, save);
  await page.goto("/");
}

const saved = async (page: Page) => {
  const text = await page.evaluate(() => localStorage.getItem("larismanis.save")!);
  return JSON.parse(text) as Record<string, unknown>;
};

async function read(page: Page, of = 6) {
  for (let at = 1; at <= of; at++) {
    await expect(line(page, at, of)).toBeVisible();
    await tap(page, "Lanjut");
  }
}

test("from Main the scene plays once, and an old save keeps its child, stars and settings", async ({
  page,
}) => {
  await start(page);
  await tap(page, "Main");
  await expect(line(page, 1)).toBeVisible();
  // Closing the game in the middle plays it again.
  await tap(page, "Lanjut");
  await expect(line(page, 2)).toBeVisible();
  await page.reload();
  await tap(page, "Main");
  await read(page);
  await expect(market(page)).toBeFocused();
  expect(await saved(page)).toEqual({
    version: 1,
    player: "tala",
    progress: PASSED,
    failsInARow: {},
    settings: SETTINGS,
    profileId: null,
    seen: ["market"],
  });
  await page.reload();
  await tap(page, "Main");
  await expect(market(page)).toBeVisible();
});

test("from the gate the scene plays once, also not after a failed 2-1", async ({ page }) => {
  test.slow();
  const { "1-4": _, ...before } = PASSED;
  await start(page, before);
  await tap(page, "Main");
  await tap(page, /^Warung 1-4, /);
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  await passShift(page);
  await tap(page, "Lanjut");
  await tap(page, "Buka Pasar");
  await read(page);
  await expect(market(page)).toBeFocused();

  await tap(page, /^Pasar 2-1, /);
  await tap(page, "Mulai");
  // The clock starts after the guide, at the first customer.
  await serveMarket(page);
  await endShift(page);
  await tap(page, "Peta");
  await expect(market(page)).toBeVisible();
  await tap(page, "Kembali ke Dunia 1");
  await tap(page, "Buka Pasar");
  await expect(market(page)).toBeVisible();
  await page.reload();
  await tap(page, "Main");
  await expect(market(page)).toBeVisible();
});

test("Lewati counts as seen, also for a tab that was open already", async ({ page, context }) => {
  await start(page);
  const other = await context.newPage();
  await other.clock.install();
  await other.goto("/");
  await expect(other.getByRole("button", { name: "Main", exact: true })).toBeVisible();

  await page.bringToFront();
  await tap(page, "Main");
  await tap(page, "Lewati");
  await expect(market(page)).toBeVisible();

  await other.bringToFront();
  await tap(other, "Main");
  await expect(market(other)).toBeVisible();
});

test("a child with a star on 2-1 gets no scene", async ({ page }) => {
  await start(page, { ...PASSED, "2-1": TWO });
  await tap(page, "Main");
  await expect(market(page)).toBeVisible();
});

test.describe("with a download that fails", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  test("without its pictures the scene can still be read and passed", async ({ page }) => {
    await page.route(/\.webp$/, (route) => route.abort());
    await start(page);
    await tap(page, "Main");
    await expect(page.locator(".opening-bubble")).toContainText("Nenek terkenal");
    await read(page);
    await expect(market(page)).toBeVisible();
  });

  for (const [what, words] of [
    ["the rule", "storyBefore"],
    ["the scene", "scene-market-1"],
  ] as const) {
    test(`without ${what} the child goes on to the map`, async ({ page }) => {
      let stopped = 0;
      await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
        const response = await route.fetch();
        const code = await response.text();
        // The chunk itself, not one that only names it.
        const found =
          words === "storyBefore"
            ? code.includes("as storyBefore")
            : code.includes(words) && code.includes("name:`market`");
        if (found) {
          stopped++;
          return route.abort();
        }
        return route.fulfill({ response });
      });
      await start(page);
      await tap(page, "Main");
      await expect(market(page)).toBeVisible();
      expect(stopped).toBeGreaterThan(0);
      // Not seen, so it comes another time.
      expect((await saved(page))["seen"]).toBeUndefined();
    });
  }
});

// 2-4 is passed, and World 2 has 8 stars. No star on 3-1.
const PASSED_TWO = { ...PASSED, "2-1": TWO, "2-2": TWO, "2-3": TWO, "2-4": TWO };
const bakery = (page: Page) => region(page, "Dunia 3: Toko Roti");

test("the scene of the bakery plays once, before the map of World 3", async ({ page }) => {
  await start(page, PASSED_TWO);
  await tap(page, "Main");
  await expect(page.locator(".opening-bubble")).toContainText("Saya mau berhenti");
  await read(page);
  await expect(bakery(page)).toBeFocused();
  expect((await saved(page))["seen"]).toEqual(["bakery"]);
  await page.reload();
  await tap(page, "Main");
  await expect(bakery(page)).toBeVisible();
});

// 3-3 is passed, and no star on 3-4.
const BEFORE_WEDDING = { ...PASSED_TWO, "3-1": TWO, "3-2": TWO, "3-3": TWO };
// 3-4 is passed, and World 3 has 8 stars. No star on 4-1.
const BEFORE_MINIMARKET = { ...BEFORE_WEDDING, "3-4": TWO };
// 4-4 is passed, and World 4 has 8 stars. No star on 5-1.
const BEFORE_HYPERMARKET = {
  ...BEFORE_MINIMARKET,
  "4-1": TWO,
  "4-2": TWO,
  "4-3": TWO,
  "4-4": TWO,
};
const clock = (page: Page) => page.getByLabel(/^Sisa waktu/);

async function takeWedding(page: Page) {
  await tap(page, "Main");
  await tap(page, /^Toko Roti 3-4, /);
  await tap(page, "Mulai");
}

test.describe("the wedding order before 3-4", () => {
  test("plays once after Mulai, and the clock starts after it", async ({ page }) => {
    test.slow();
    await start(page, BEFORE_WEDDING);
    await takeWedding(page);
    await expect(page.locator(".opening-bubble")).toContainText("besok kami menikah");
    // Closing the game in the middle plays it again.
    await tap(page, "Lanjut");
    await expect(line(page, 2, 5)).toBeVisible();
    await page.reload();
    await takeWedding(page);
    await expect(line(page, 1, 5)).toBeVisible();
    // Longer than the whole shift.
    await page.clock.fastForward("05:00");
    await read(page, 5);
    await expect(clock(page)).toHaveAccessibleName(/ (3:00|2:5\d)$/);
    expect((await saved(page))["seen"]).toEqual(["wedding"]);

    // Ulangi, then a second visit: the shift at once.
    await page.locator(".lm-pause").tap();
    await tap(page, "Ulangi");
    await expect(clock(page)).toBeVisible();
    await expect(page.locator(".opening")).toHaveCount(0);
    await page.reload();
    await takeWedding(page);
    await expect(clock(page)).toBeVisible();
    await expect(page.locator(".opening")).toHaveCount(0);
  });

  test("never plays with a star on 3-4, also not from Main lagi", async ({ page }) => {
    test.slow();
    await start(page, { ...BEFORE_WEDDING, "3-4": TWO });
    // World 3 is passed, so Main leads to World 4, and first to its scene.
    await tap(page, "Main");
    await tap(page, "Lewati");
    await tap(page, "Kembali ke Dunia 3");
    await tap(page, /^Toko Roti 3-4, /);
    await tap(page, "Mulai");
    for (let served = 0; served < 3; served++) {
      await serveBread(page);
    }
    await endShift(page);
    await tap(page, "Main lagi");
    await expect(clock(page)).toBeVisible();
    await expect(page.locator(".opening")).toHaveCount(0);
    // Only the scene of World 4.
    expect((await saved(page))["seen"]).toEqual(["minimarket"]);
  });

  test.describe("with a download that fails", () => {
    // The worker would answer in the place of the test.
    test.use({ serviceWorkers: "block" });

    test("without its pictures the order can still be read and passed", async ({ page }) => {
      await page.route(/scene-wedding-[^/]*\.webp$/, (route) => route.abort());
      await start(page, BEFORE_WEDDING);
      await takeWedding(page);
      await expect(page.locator(".opening-bubble")).toContainText("besok kami menikah");
      await read(page, 5);
      await expect(clock(page)).toBeVisible();
    });

    test("without the scene the child goes on to the shift", async ({ page }) => {
      let stopped = 0;
      await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
        const response = await route.fetch();
        const code = await response.text();
        if (code.includes("scene-wedding-1") && code.includes("name:`wedding`")) {
          stopped++;
          return route.abort();
        }
        return route.fulfill({ response });
      });
      await start(page, BEFORE_WEDDING);
      await takeWedding(page);
      await expect(clock(page)).toBeVisible();
      expect(stopped).toBeGreaterThan(0);
      // Not seen, so it comes another time.
      expect((await saved(page))["seen"]).toBeUndefined();
    });
  });
});

test("the scene of the minimarket plays once, before the map of World 4", async ({ page }) => {
  await start(page, BEFORE_MINIMARKET);
  await tap(page, "Main");
  await expect(page.locator(".opening-bubble")).toContainText("Kue pengantinnya");
  await read(page, 8);
  await expect(region(page, "Dunia 4: Minimarket")).toBeFocused();
  expect((await saved(page))["seen"]).toEqual(["minimarket"]);
  await page.reload();
  await tap(page, "Main");
  await expect(region(page, "Dunia 4: Minimarket")).toBeVisible();
});

test("the scene of the hypermarket plays once, before the map of World 5", async ({ page }) => {
  await start(page, BEFORE_HYPERMARKET);
  await tap(page, "Main");
  await expect(page.locator(".opening-bubble")).toContainText("Nek, boleh saya");
  await read(page, 5);
  await expect(region(page, "Dunia 5: Hypermarket")).toBeFocused();
  expect((await saved(page))["seen"]).toEqual(["hypermarket"]);
  await page.reload();
  await tap(page, "Main");
  await expect(region(page, "Dunia 5: Hypermarket")).toBeVisible();
});

async function openShop(page: Page) {
  await tap(page, /^Hypermarket 5-1, /);
  await tap(page, "Mulai");
}
const toShop = async (page: Page) => {
  await tap(page, "Main");
  await tap(page, "Lewati");
  await openShop(page);
};

test.describe("the opening of the hypermarket before 5-1", () => {
  test("a new visitor sees scene 5, then the map, then this one after Mulai", async ({ page }) => {
    test.slow();
    await start(page, BEFORE_HYPERMARKET);
    await tap(page, "Main");
    await read(page, 5);
    await expect(region(page, "Dunia 5: Hypermarket")).toBeFocused();
    await expect(page.locator(".opening")).toHaveCount(0);
    await openShop(page);
    await expect(page.locator(".opening-bubble")).toContainText("kita buka");
    // Longer than the whole shift.
    await page.clock.fastForward("05:00");
    await read(page, 4);
    await expect(clock(page)).toHaveAccessibleName(/ (3:00|2:5\d)$/);
    expect((await saved(page))["seen"]).toEqual(["hypermarket", "grandopening"]);

    await page.reload();
    await tap(page, "Main");
    await openShop(page);
    await expect(clock(page)).toBeVisible();
    await expect(page.locator(".opening")).toHaveCount(0);
  });

  test.describe("with a download that fails", () => {
    // The worker would answer in the place of the test.
    test.use({ serviceWorkers: "block" });

    test("without its pictures the scene can still be read and passed", async ({ page }) => {
      await page.route(/scene-grandopening-[^/]*\.webp$/, (route) => route.abort());
      await start(page, BEFORE_HYPERMARKET);
      await toShop(page);
      await expect(page.locator(".opening-bubble")).toContainText("kita buka");
      await read(page, 4);
      await expect(clock(page)).toBeVisible();
    });

    test("without the scene the child goes on to the shift", async ({ page }) => {
      let stopped = 0;
      await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
        const response = await route.fetch();
        const code = await response.text();
        if (code.includes("scene-grandopening-1") && code.includes("name:`grandopening`")) {
          stopped++;
          return route.abort();
        }
        return route.fulfill({ response });
      });
      await start(page, BEFORE_HYPERMARKET);
      await toShop(page);
      await expect(clock(page)).toBeVisible();
      expect(stopped).toBeGreaterThan(0);
      // Not seen, so it comes another time. Scene 5 was skipped.
      expect((await saved(page))["seen"]).toEqual(["hypermarket"]);
    });
  });
});

// 5-4 is passed, and World 5 has 8 stars. No star on 6-1.
const BEFORE_BRANCHES = {
  ...BEFORE_HYPERMARKET,
  "5-1": TWO,
  "5-2": TWO,
  "5-3": TWO,
  "5-4": TWO,
};
const branches = (page: Page) => region(page, "Dunia 6: Cabang");

test("the scene of the branches plays once, before the map of World 6", async ({ page }) => {
  await start(page, BEFORE_BRANCHES);
  await tap(page, "Main");
  await expect(page.locator(".opening-bubble")).toContainText("Barangnya bagus-bagus!");
  await read(page, 5);
  await expect(branches(page)).toBeFocused();
  expect((await saved(page))["seen"]).toEqual(["branches"]);
  await page.reload();
  await tap(page, "Main");
  await expect(branches(page)).toBeVisible();
});

test.describe("the scene of the branches with a download that fails", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  test("without its pictures the scene can still be read and passed", async ({ page }) => {
    await page.route(/scene-branches-[^/]*\.webp$/, (route) => route.abort());
    await start(page, BEFORE_BRANCHES);
    await tap(page, "Main");
    await expect(page.locator(".opening-bubble")).toContainText("Barangnya bagus-bagus!");
    await read(page, 5);
    await expect(branches(page)).toBeVisible();
  });

  test("without the scene the child goes on to the map", async ({ page }) => {
    let stopped = 0;
    await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      if (code.includes("scene-branches-1") && code.includes("name:`branches`")) {
        stopped++;
        return route.abort();
      }
      return route.fulfill({ response });
    });
    await start(page, BEFORE_BRANCHES);
    await tap(page, "Main");
    await expect(branches(page)).toBeVisible();
    expect(stopped).toBeGreaterThan(0);
    // Not seen, so it comes another time.
    expect((await saved(page))["seen"]).toBeUndefined();
  });
});

// The four cities of World 6, each with its scene before the first shift of its stage.
const CITIES = [
  { at: "6-1", name: "Bandung", scene: "bandung", words: "Syal ini rajutan" },
  { at: "6-2", name: "Yogyakarta", scene: "yogya", words: "Bakpia dan batik" },
  { at: "6-3", name: "Bali", scene: "bali", words: "Gelang ini buatan" },
  { at: "6-4", name: "Jakarta", scene: "jakarta", words: "Barang dari Bandung" },
] as const;
type City = (typeof CITIES)[number];
// The stages of World 6 before this city are passed.
const beforeCity = (city: City) => ({
  ...BEFORE_BRANCHES,
  ...Object.fromEntries(CITIES.slice(0, CITIES.indexOf(city)).map(({ at }) => [at, TWO])),
});
async function openCity(page: Page, { at, name }: City) {
  await tap(page, new RegExp(`^${name} ${at}, `));
  await tap(page, "Mulai");
}
async function toCity(page: Page, city: City) {
  await tap(page, "Main");
  // Before the first stage, the scene of the map is due too.
  if (city.at === "6-1") {
    await tap(page, "Lewati");
  }
  await openCity(page, city);
}

for (const city of CITIES) {
  const { at, name, scene, words } = city;
  test.describe(`the scene of ${name} before ${at}`, () => {
    test("plays once after Mulai, and the clock starts after it", async ({ page }) => {
      test.slow();
      await start(page, beforeCity(city));
      await toCity(page, city);
      await expect(page.locator(".opening-bubble")).toContainText(words);
      // Longer than the whole shift.
      await page.clock.fastForward("06:00");
      await read(page, 2);
      await expect(clock(page)).toHaveAccessibleName(
        at === "6-4" ? / (5:00|4:5\d)$/ : / (4:00|3:5\d)$/,
      );
      expect((await saved(page))["seen"]).toContain(scene);

      await page.reload();
      await tap(page, "Main");
      await openCity(page, city);
      await expect(clock(page)).toBeVisible();
      await expect(page.locator(".opening")).toHaveCount(0);
    });

    test.describe("with a download that fails", () => {
      // The worker would answer in the place of the test.
      test.use({ serviceWorkers: "block" });

      test("without its pictures the scene can still be read and passed", async ({ page }) => {
        await page.route(new RegExp(`scene-${scene}-[^/]*\\.webp$`), (route) => route.abort());
        await start(page, beforeCity(city));
        await toCity(page, city);
        await expect(page.locator(".opening-bubble")).toContainText(words);
        await read(page, 2);
        await expect(clock(page)).toBeVisible();
      });

      test("without the scene the child goes on to the shift", async ({ page }) => {
        let stopped = 0;
        await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
          const response = await route.fetch();
          const code = await response.text();
          if (code.includes(`scene-${scene}-1`) && code.includes(`name:\`${scene}\``)) {
            stopped++;
            return route.abort();
          }
          return route.fulfill({ response });
        });
        await start(page, beforeCity(city));
        await toCity(page, city);
        await expect(clock(page)).toBeVisible();
        expect(stopped).toBeGreaterThan(0);
        // Not seen, so it comes another time.
        expect((await saved(page))["seen"] ?? []).not.toContain(scene);
      });
    });
  });
}

for (const [i, city] of CITIES.slice(0, -1).entries()) {
  const next = CITIES[i + 1]!;
  test(`the ticket after ${city.at} goes to the city of the next scene`, async ({ page }) => {
    test.slow();
    await start(page, beforeCity(city));
    await toCity(page, city);
    await tap(page, "Lewati");
    await shiftToReport(page, 2);
    await solveReport(page);
    await expect(page.getByRole("img", { name: `Tiket ke ${next.name}` })).toBeVisible();
    await tapWhenReady(page, page.locator(".report-next button"));
    await tap(page, "Lanjut");
    await openCity(page, next);
    await expect(page.locator(".opening-bubble")).toContainText(next.words);
  });
}

// The same with no real scene: the market's is moved to 2-1 in the build.
test.describe("a scene before a shift", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  const beforeTwo = (page: Page, broken = false) =>
    page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      if (broken && code.includes("as storyBefore")) {
        return route.abort();
      }
      return route.fulfill({ response, body: code.replace("scenes:{map:", 'scenes:{"2-1":') });
    });

  async function mulai(page: Page) {
    await tap(page, "Main");
    await expect(market(page)).toBeVisible();
    await tap(page, /^Pasar 2-1, /);
    await tap(page, "Mulai");
  }

  test("plays after Mulai, once, and not after the shift", async ({ page }) => {
    test.slow();
    await beforeTwo(page);
    await start(page);
    await mulai(page);
    await read(page);
    await serveMarket(page);
    await endShift(page);
    await tap(page, "Peta");
    await expect(market(page)).toBeVisible();
    expect((await saved(page))["seen"]).toEqual(["market"]);
    await tap(page, /^Pasar 2-1, /);
    await tap(page, "Mulai");
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  });

  test("that does not download leaves the shift open", async ({ page }) => {
    await beforeTwo(page, true);
    await start(page);
    await mulai(page);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  });
});

test.describe("Lihat cerita", () => {
  // The worker would answer in the place of the test.
  test.use({ serviceWorkers: "block" });

  // 1-1 to 3-4, passed before the scenes came to the game.
  const THREE = Object.fromEntries(
    [1, 2, 3].flatMap((world) => [1, 2, 3, 4].map((stage) => [`${world}-${stage}`, TWO])),
  );
  const choice = (page: Page) => region(page, "Kamu mau jadi siapa?");
  const card = (page: Page) => page.getByRole("dialog", { name: "Lihat cerita" });
  const scene = (page: Page) => page.locator(".opening");
  const raw = (page: Page) => page.evaluate(() => localStorage.getItem("larismanis.save"));

  async function open(page: Page, progress: Record<string, typeof TWO>) {
    await start(page, progress);
    await tap(page, "Main");
    // With World 3 passed, the scene of World 4 comes first. Skipped, it is seen, so it is listed too.
    if (progress === THREE) {
      await tap(page, "Lewati");
    }
    await tap(page, /^Ganti pemain/);
    await expect(choice(page)).toBeVisible();
  }

  test("with only the opening it plays at once, and returns to the choice", async ({ page }) => {
    await open(page, {});
    const before = await raw(page);
    await tap(page, "Lihat cerita");
    await expect(scene(page)).toContainText("Hore, libur sekolah!");
    await expect(card(page)).toHaveCount(0);
    await tap(page, "Lewati");
    await expect(choice(page)).toBeVisible();
    expect(await raw(page)).toBe(before);
  });

  test("lists the scenes reached, by keyboard too, and saves nothing", async ({ page }) => {
    await open(page, THREE);
    const before = await raw(page);
    const button = page.getByRole("button", { name: "Lihat cerita" });
    const title = (name: string) => card(page).getByRole("button", { name });
    // The screen takes the focus first. Then its buttons stop ignoring the taps of that moment.
    async function openCard() {
      await expect(choice(page)).toBeFocused();
      await page.clock.runFor(700);
      await button.press("Enter");
      await expect(title("Libur sekolah")).toBeFocused();
    }

    await openCard();
    await expect(card(page).getByRole("listitem")).toHaveText([
      "Libur sekolah",
      "Lapak di pasar",
      "Resep Opa Roti",
      "Pesanan pengantin",
      "Alat pindai termurah",
    ]);
    // After the card has faded in, or axe reads its colors half way.
    await card(page).evaluate((dialog) =>
      Promise.all(dialog.getAnimations().map((one) => one.finished)),
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    // Main went fullscreen, and the first Escape in WebKit only leaves that.
    await page.evaluate(() => document.exitFullscreen());
    await page.keyboard.press("Escape");
    await expect(card(page)).toHaveCount(0);
    await expect(button).toBeFocused();
    // Back to the screen's focus, as a new screen has it.
    await choice(page).focus();

    for (const [name, words] of [
      ["Lapak di pasar", "Nenek terkenal"],
      ["Libur sekolah", "Hore, libur sekolah!"],
    ] as const) {
      await openCard();
      await page.clock.runFor(700);
      await title(name).press("Enter");
      await expect(scene(page)).toContainText(words);
      await read(page);
      await expect(card(page)).toHaveCount(0);
    }
    await expect(choice(page)).toBeVisible();
    expect(await raw(page)).toBe(before);
  });

  test.describe("on a small phone", () => {
    test.use({ viewport: { width: 640, height: 360 } });

    test("every title can be read and tapped", async ({ page }) => {
      // Every stage passed, so every scene of World 1 to 6 is listed.
      await open(
        page,
        Object.fromEntries(
          [1, 2, 3, 4, 5, 6].flatMap((w) => [1, 2, 3, 4].map((s) => [`${w}-${s}`, TWO])),
        ),
      );
      await tap(page, "Lihat cerita");
      await expect(card(page).getByRole("listitem")).toHaveCount(13);
      await card(page).evaluate((dialog) =>
        Promise.all(dialog.getAnimations().map((one) => one.finished)),
      );
      for (const button of await card(page).getByRole("button").all()) {
        const box = (await button.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(48);
        await expect(button).toBeInViewport({ ratio: 1 });
        // Nothing lies over it.
        await button.click({ trial: true });
      }
      await expect(card(page).getByRole("heading")).toBeInViewport({ ratio: 1 });
      // No title is cut off in its button.
      expect(
        await card(page)
          .locator("li span")
          .evaluateAll((all) =>
            all
              .filter((words) => {
                const inner = words.getBoundingClientRect();
                const outer = words.parentElement!.getBoundingClientRect();
                const out = inner.left < outer.left || inner.right > outer.right;
                return out || inner.top < outer.top || inner.bottom > outer.bottom;
              })
              .map((words) => words.textContent),
          ),
      ).toEqual([]);
    });
  });

  test("has the ending as Pulang, which returns to the choice", async ({ page }) => {
    await open(page, HOME);
    const before = await raw(page);
    await tap(page, "Lihat cerita");
    await tap(page, "Pulang");
    await expect(line(page, 1, 12)).toBeVisible();
    await tap(page, "Lewati");
    await expect(choice(page)).toBeVisible();
    expect(await raw(page)).toBe(before);
  });

  test("a card closed before the scene is in plays nothing", async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let asked = 0;
    await page.route(/scene-market-1.*|\/assets\/market-[^/]+\.js$/, async (route) => {
      asked++;
      await held;
      await route.continue();
    });
    await open(page, THREE);
    await tap(page, "Lihat cerita");
    await tap(page, "Lapak di pasar");
    await expect.poll(() => asked).toBeGreaterThan(0);
    await tap(page, "Tutup");
    const arrived = page.waitForResponse(/\/assets\/market-[^/]+\.js$/);
    release();
    await arrived;
    // Real time, for the scene to open if it wrongly did: the page's own timers are stopped.
    await page.waitForTimeout(1000);
    await expect(choice(page)).toBeVisible();
    await expect(scene(page)).toHaveCount(0);
  });

  test("a scene of World 6 that does not download does not name the warung", async ({ page }) => {
    await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      return code.includes("scene-ending-1") && code.includes("name:`ending`")
        ? route.abort()
        : route.fulfill({ response });
    });
    await open(page, HOME);
    await tap(page, "Lihat cerita");
    await tap(page, "Pulang");
    await expect(
      page.getByRole("dialog", { name: /^Internetnya putus\. Kamu masih bisa main di toko lain/ }),
    ).toBeVisible();
  });

  test("a scene that does not download gets Nenek's card, and the game goes on", async ({
    page,
  }) => {
    await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
      const response = await route.fetch();
      const code = await response.text();
      return code.includes("scene-market-1") && code.includes("name:`market`")
        ? route.abort()
        : route.fulfill({ response });
    });
    await open(page, THREE);
    const before = await raw(page);
    await tap(page, "Lihat cerita");
    await tap(page, "Lapak di pasar");
    await expect(page.getByRole("dialog", { name: /^Internetnya putus/ })).toBeVisible();
    await tap(page, "Oke");
    await tap(page, "Libur sekolah");
    await expect(scene(page)).toContainText("Hore, libur sekolah!");
    expect(await raw(page)).toBe(before);
  });
});

// 6-4 is passed, so "Pulang" is open.
const HOME = { ...BEFORE_BRANCHES, "6-1": TWO, "6-2": TWO, "6-3": TWO, "6-4": TWO };
const pulang = (page: Page) => tap(page, "Pulang, lihat akhir cerita lagi");
async function toEnding(page: Page) {
  await tap(page, "Main");
  await pulang(page);
}

test.describe("the ending from Pulang", () => {
  test("has the logo after the last line only, and Selesai and Lewati lead to the map", async ({
    page,
  }) => {
    await start(page, HOME);
    await toEnding(page);
    const before = await saved(page);
    for (let at = 1; at <= 12; at++) {
      await expect(line(page, at, 12)).toBeVisible();
      await expect(page.locator(".ending-logo")).toHaveCount(0);
      await tap(page, "Lanjut");
    }
    await expect(page.locator(".ending-logo")).toBeVisible();
    await expect(page.locator(".opening [aria-live]")).toHaveText("Laris Manis");
    await expect(page.locator(".opening-bubble, .opening-sign, .opening-dots")).toHaveCount(0);
    await expect(page.locator(".opening").getByRole("button")).toHaveText(["Selesai"]);
    await tap(page, "Selesai");
    await expect(branches(page)).toBeFocused();

    await pulang(page);
    await tap(page, "Lewati");
    await expect(branches(page)).toBeFocused();
    expect(await saved(page)).toEqual(before);
  });

  test("with reduced motion has the logo at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await start(page, HOME);
    await toEnding(page);
    await read(page, 12);
    await expect(page.locator(".ending-logo")).toHaveCSS("animation-name", "none");
  });

  test.describe("with a download that fails", () => {
    // The worker would answer in the place of the test.
    test.use({ serviceWorkers: "block" });

    test("without its pictures the ending can still be read and passed", async ({ page }) => {
      await page.route(/scene-ending-[^/]*\.webp$/, (route) => route.abort());
      await start(page, HOME);
      await toEnding(page);
      await expect(page.locator(".opening-bubble")).toContainText("Nek, toko kita");
      await read(page, 12);
      await tap(page, "Selesai");
      await expect(branches(page)).toBeVisible();
    });

    test("without the ending Nenek's card comes, with a retry", async ({ page }) => {
      await page.route(/\/assets\/[^/]+\.js$/, async (route) => {
        const response = await route.fetch();
        const code = await response.text();
        return code.includes("scene-ending-1") && code.includes("name:`ending`")
          ? route.abort()
          : route.fulfill({ response });
      });
      await start(page, HOME);
      await toEnding(page);
      await expect(
        page.getByRole("dialog", {
          name: /^Internetnya putus\. Kamu masih bisa main di toko lain/,
        }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Coba lagi", exact: true })).toBeVisible();
      await tap(page, "Peta");
      await expect(branches(page)).toBeVisible();
    });
  });
});

// Words that reach past the window, or cover a face, the dots or a button. `more`: faces that do not
// blink, by their eyes in the units of the picture.
const faults = (page: Page, more: ReadonlyArray<readonly [number, number]> = []) =>
  page.evaluate((more) => {
    const boxes = (selector: string) =>
      [...document.querySelectorAll(selector)].map((element) => element.getBoundingClientRect());
    const eyes = boxes(".village-picture:not([hidden]) .shut-eyes");
    const picture = boxes(".village-picture:not([hidden]) > div")[0]!;
    const unit = picture.width / 844;
    // As large as a pair of shut eyes.
    eyes.push(
      ...more.map(
        ([x, y]) =>
          new DOMRect(
            picture.left + (x - 60) * unit,
            picture.bottom - (y + 32) * unit,
            120 * unit,
            64 * unit,
          ),
      ),
    );
    const kept = [...eyes, ...boxes(".opening-dots span"), ...boxes(".opening-buttons button")];
    const found: Array<string> = eyes.length < 2 && more.length === 0 ? ["no eyes"] : [];
    const words = ".opening-bubble, .opening-sign, .ending-logo";
    for (const element of document.querySelectorAll(words)) {
      // With the tail, which hangs under the bubble. The logo's ropes reach out of the window.
      const parts = element.matches(".ending-logo") ? [] : element.querySelectorAll("*");
      for (const part of [element, ...parts]) {
        const { left, top, right, bottom } = part.getBoundingClientRect();
        if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) {
          found.push(`${element.textContent} is outside the window`);
        }
        if (
          kept.some((e) => e.left < right && e.right > left && e.top < bottom && e.bottom > top)
        ) {
          found.push(`${element.textContent} covers a face, a dot or a button`);
        }
      }
    }
    return [...new Set(found)];
  }, more);

// Who does not blink in each picture of the ending: Oyen, and those who smile with their eyes shut,
// Nenek, Bapak and Kakek Caping.
const SMILING: Partial<Record<number, ReadonlyArray<readonly [number, number]>>> = {
  1: [
    [154, 262],
    [600, 282],
  ],
  2: [[738, 244]],
  3: [
    [252, 256],
    [554, 305],
  ],
  4: [[397, 237]],
  5: [[432, 260]],
};
// The picture of each line of the ending.
const ENDING = [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5, 5];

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

    for (const [name, progress, open, of] of [
      ["market", PASSED, (page: Page) => tap(page, "Main"), 6],
      ["bakery", PASSED_TWO, (page: Page) => tap(page, "Main"), 6],
      ["wedding", BEFORE_WEDDING, takeWedding, 5],
      ["minimarket", BEFORE_MINIMARKET, (page: Page) => tap(page, "Main"), 8],
      ["hypermarket", BEFORE_HYPERMARKET, (page: Page) => tap(page, "Main"), 5],
      ["grandopening", BEFORE_HYPERMARKET, toShop, 4],
      ["branches", BEFORE_BRANCHES, (page: Page) => tap(page, "Main"), 5],
      ["ending", HOME, toEnding, 12],
      ...CITIES.map(
        (city) => [city.scene, beforeCity(city), (page: Page) => toCity(page, city), 2] as const,
      ),
    ] as const) {
      test(`no words of the ${name} scene leave the window or cover a face`, async ({
        page,
      }, info) => {
        await start(page, progress);
        await open(page);
        const ending = name === "ending";
        // The ending has one step more: the logo, without dots.
        for (let at = 1; at <= of + (ending ? 1 : 0); at++) {
          await expect(at > of ? page.locator(".ending-logo") : line(page, at, of)).toBeVisible();
          await expect
            .poll(() =>
              page
                .locator(".village-picture:not([hidden]) img")
                .evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
            )
            .toBe(true);
          const picture = ENDING[Math.min(at, of) - 1];
          expect(await faults(page, ending ? SMILING[picture!] : [])).toEqual([]);
          const shots = process.env["SHOTS"];
          if (shots && info.project.name === "chromium") {
            await page.screenshot({
              path: `${shots}/${name}-${viewport.width}x${viewport.height}-${at}.png`,
            });
          }
          await tap(page, at > of ? "Selesai" : "Lanjut");
        }
      });
    }
  });
}
