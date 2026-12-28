// The maps of all four worlds in the look of the village, and the child who walks and runs on them.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, passShift, serveBasket, serveBread, serveMarket, tapWhenReady } from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  // The shift is 2D, which a runner without a graphics card draws faster. The map is the same.
  await page.route("**/*.glb", (route) => route.abort());
  await page.clock.install();
});
test.afterEach(() => expect(errors).toEqual([]));

const button = (page: Page, name: RegExp) => page.getByRole("button", { name });
const tap = (page: Page, name: RegExp) => tapWhenReady(page, button(page, name));
const child = (page: Page) => page.locator(".map-kid");
const hand = (page: Page) => page.locator(".map-over .lm-point");
const walking = (page: Page) => page.locator('.map-kid-art[style*="-walk-"]');

// Where the child stands, from the left of the screen.
async function feet(page: Page) {
  const box = (await child(page).boundingBox())!;
  return box.x + box.width / 2;
}

// Passes 1-2, and gives where the child stood before.
async function passStage(page: Page, address = "/") {
  const save = JSON.stringify({
    version: 1,
    player: "bimo",
    progress: { "1-1": { stars: 3, gold: true } },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto(address);
  await tap(page, /^Main$/);
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
  const before = (await child(page).count()) ? await feet(page) : 0;
  await tap(page, /^Warung 1-2/);
  await tap(page, /^Mulai$/);
  await passShift(page);
  await tap(page, /^Lanjut$/);
  await expect(button(page, /^Warung 1-3, main berikutnya/)).toBeVisible();
  return before;
}

test("after a passed stage the child walks to the next one, once", async ({ page }) => {
  const before = await passStage(page);
  await expect(child(page)).toBeVisible();
  expect(Math.abs((await feet(page)) - before)).toBeLessThan(2);
  await expect(hand(page)).toHaveCount(0);

  // The pictures of the walk come in real time.
  await expect(async () => {
    await page.clock.runFor(50);
    await expect(walking(page)).toHaveCount(1, { timeout: 100 });
  }).toPass();
  await page.clock.runFor(500);
  const halfway = await feet(page);
  expect(halfway).toBeGreaterThan(before + 15);

  await page.clock.runFor(2000);
  await expect(walking(page)).toHaveCount(0);
  await expect(hand(page)).toBeVisible();
  const there = await feet(page);
  expect(there).toBeGreaterThan(halfway + 30);

  // The same stage again: they are there already.
  await tap(page, /^Kembali/);
  await tap(page, /^Main$/);
  await expect(hand(page)).toBeVisible();
  expect(Math.abs((await feet(page)) - there)).toBeLessThan(2);
});

test("the next stage can be started while the child walks", async ({ page }) => {
  await passStage(page);
  await expect(hand(page)).toHaveCount(0);
  await tap(page, /^Warung 1-3/);
  await tap(page, /^Mulai$/);
  await expect(page.getByLabel(/^0 dari \d+ pelanggan terlayani$/)).toBeVisible();
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the child is at the next stage at once", async ({ page }) => {
    const before = await passStage(page);
    await expect(hand(page)).toBeVisible();
    expect(await feet(page)).toBeGreaterThan(before + 60);
  });
});

test("a walk that does not download leaves the child at the next stage", async ({ page }) => {
  await page.route("**/*-walk-*.webp", (route) => route.abort());
  const before = await passStage(page);
  await expect(hand(page)).toBeVisible();
  expect(await feet(page)).toBeGreaterThan(before + 60);
});

test("the address of 2D shows the drawn map, without the pictures", async ({ page }) => {
  const pictures: Array<string> = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".webp")) {
      pictures.push(request.url());
    }
  });
  await passStage(page, "/?look=2d");
  await expect(page.locator(".map-village")).toHaveCount(0);
  await expect(child(page)).toHaveCount(0);
  await expect(hand(page)).toBeVisible();
  expect(pictures).toEqual([]);
});

const THREE = { stars: 3, gold: true };

const TWO = { stars: 2, gold: false };
const MARKET = { name: "Pasar", region: "Dunia 2: Pasar", serve: serveMarket };
const WORLDS = ["1", "2", "3"].map((world) => [1, 2, 3, 4].map((at) => `${world}-${at}`));

// Passes a stage of a later world with every stage before it passed. `again`: it had two stars.
async function passStageOf(
  page: Page,
  world: typeof MARKET,
  stage: string,
  passed: ReadonlyArray<string>,
  again = false,
) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: Object.fromEntries([
      ...passed.map((one) => [one, THREE] as const),
      ...(again ? [[stage, TWO] as const] : []),
    ]),
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["bakery", "minimarket", "hypermarket"],
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto("/");
  await tap(page, /^Main$/);
  if (again && stage.startsWith("3-")) {
    // The stars of the bakery open the minimarket, and Main leads there.
    await tap(page, /^Kembali ke Dunia 3$/);
  }
  if (again && stage.startsWith("4-")) {
    // And those of the minimarket open the hypermarket.
    await tap(page, /^Kembali ke Dunia 4$/);
  }
  await expect(page.getByRole("region", { name: world.region })).toBeVisible();
  await expect(page.locator(".map-village")).toBeVisible();
  const before = await feet(page);
  await tap(page, new RegExp(`^${world.name} ${stage}`));
  await tap(page, /^Mulai$/);
  // All of them, because the badge asks for three stars.
  const label = await page.getByLabel(/pelanggan terlayani$/).getAttribute("aria-label");
  const target = Number(label!.match(/dari (\d+)/)![1]);
  for (let count = 0; count < target; count++) {
    await world.serve(page);
  }
  await endShift(page);
  await tap(page, /^Lanjut$/);
  return before;
}

test("on the market map the child walks to the next stage too", async ({ page }) => {
  const before = await passStageOf(page, MARKET, "2-2", [...WORLDS[0]!, "2-1"]);
  await expect(button(page, /^Pasar 2-3, main berikutnya/)).toBeVisible();
  expect(Math.abs((await feet(page)) - before)).toBeLessThan(2);
  await expect(async () => {
    await page.clock.runFor(50);
    await expect(walking(page)).toHaveCount(1, { timeout: 100 });
  }).toPass();
  await page.clock.runFor(2000);
  await expect(walking(page)).toHaveCount(0);
  await expect(hand(page)).toBeVisible();
  expect(await feet(page)).toBeGreaterThan(before + 60);
});

test("the badge of the market is in the village", async ({ page }) => {
  await passStageOf(page, MARKET, "2-4", [...WORLDS[0]!, "2-1", "2-2", "2-3"]);
  await expect(page.getByRole("heading", { name: "Jagoan Pasar!" })).toBeVisible();
  await expect(page.locator('.village-picture img[src*="pasar"]')).toBeVisible();
});

for (const [world, first, next, others, title, picture] of [
  [
    { name: "Toko Roti", region: "Dunia 3: Toko Roti", serve: serveBread },
    "3-1",
    /^Toko Roti 3-2, main berikutnya/,
    ["3-2", "3-3", "3-4"],
    "Jagoan Toko Roti!",
    "bakery",
  ],
  [
    { name: "Minimarket", region: "Dunia 4: Minimarket", serve: serveBasket },
    "4-1",
    /^Minimarket 4-2, main berikutnya/,
    ["4-2", "4-3", "4-4"],
    "Jagoan Minimarket!",
    "minimarket",
  ],
] as const) {
  const older = WORLDS.slice(0, Number(first[0]) - 1).flat();

  test(`on the ${picture} map the child walks to the next stage too`, async ({ page }) => {
    const before = await passStageOf(page, world, first, older);
    await expect(button(page, next)).toBeVisible();
    await expect(page.locator(".map-village")).toBeVisible();
    expect(Math.abs((await feet(page)) - before)).toBeLessThan(2);
    await expect(async () => {
      await page.clock.runFor(50);
      await expect(walking(page)).toHaveCount(1, { timeout: 100 });
    }).toPass();
    await page.clock.runFor(2000);
    await expect(walking(page)).toHaveCount(0);
    await expect(hand(page)).toBeVisible();
    expect(await feet(page)).toBeGreaterThan(before + 60);
  });

  test(`the badge of the ${picture} is in the village`, async ({ page }) => {
    // With every star of the bakery, Main leads on to the minimarket.
    await passStageOf(page, world, first, [...older, ...others], true);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await expect(page.locator(`.village-picture img[src*="${picture}"]`)).toBeVisible();
  });
}

const card = (page: Page, stage?: string) =>
  page.getByRole("dialog", stage ? { name: new RegExp(stage) } : {});
const stageButton = (page: Page, stage: string) =>
  button(page, new RegExp(`^(Warung|Toko Roti) ${stage},`));
// The rows of a strip are 112 px high. The last six of its twelve are of the way to the left.
const facesLeft = async (page: Page) => {
  const position = await walking(page).evaluate((art: HTMLElement) => art.style.backgroundPosition);
  return -Number.parseInt(position.split(" ")[1]!) >= 6 * 112;
};

// Opens the map of the newest world with these stages passed, then stops the clock, so only `runFor`
// moves the time.
// `settled` is false for a test that keeps a picture waiting.
async function openWith(page: Page, passed: ReadonlyArray<string>, address = "/", settled = true) {
  const save = JSON.stringify({
    version: 1,
    player: "bimo",
    progress: Object.fromEntries(passed.map((stage) => [stage, THREE])),
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["minimarket", "hypermarket"],
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto(address);
  await tap(page, /^Main$/);
  await expect(page.getByRole("region", { name: /^Dunia / })).toBeVisible();
  if (settled) {
    await page.waitForLoadState("networkidle");
  }
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

// A tap on a stage, without the wait that a new screen needs.
const go = (page: Page, stage: string) => stageButton(page, stage).tap();

async function closeCard(page: Page) {
  await page.clock.runFor(700);
  await button(page, /^Tutup$/).tap();
  await expect(card(page)).toHaveCount(0);
}

const THREE_STAGES = ["1-1", "1-2", "1-3"];

test("a near and a far stage are reached, forward and back", async ({ page }) => {
  await openWith(page, THREE_STAGES);
  const newest = await feet(page);
  const dots = await page.locator(".map-dot-walked").count();
  await page.clock.runFor(700);

  await go(page, "1-3");
  await page.clock.runFor(100);
  await expect(walking(page)).toHaveCount(1);
  expect(await facesLeft(page)).toBe(true);
  await expect(hand(page)).toHaveCount(0);
  await expect(card(page)).toHaveCount(0);
  await page.clock.runFor(1900);
  await expect(card(page, "1-3")).toBeVisible();
  const near = await feet(page);
  expect(near).toBeLessThan(newest - 60);
  await expect(hand(page)).toBeVisible();
  // The dots stay colored up to the newest open stage.
  await expect(page.locator(".map-dot-walked")).toHaveCount(dots);
  await closeCard(page);

  await go(page, "1-1");
  // 2.1 s: the top speed of a run.
  await page.clock.runFor(2300);
  await expect(card(page, "1-1")).toBeVisible();
  const first = await feet(page);
  expect(first).toBeLessThan(near - 60);
  await closeCard(page);

  await go(page, "1-4");
  await page.clock.runFor(100);
  expect(await facesLeft(page)).toBe(false);
  // 2.9 s in all.
  await page.clock.runFor(2900);
  await expect(card(page, "1-4")).toBeVisible();
  expect(Math.abs((await feet(page)) - newest)).toBeLessThan(2);
});

test("the child moves in every frame of a walk, not only when the picture changes", async ({
  page,
}) => {
  await openWith(page, ["1-1"]);
  await page.clock.runFor(700);
  // A run at its slowest, which changes its picture in about 2 of 3 frames.
  await go(page, "1-1");
  await page.clock.runFor(100);
  const places = new Set<string>();
  for (let frame = 0; frame < 60; frame++) {
    await page.clock.runFor(16);
    places.add(await child(page).evaluate((kid: HTMLElement) => kid.style.transform));
  }
  await expect(walking(page)).toHaveCount(1);
  expect(places.size).toBeGreaterThan(57);
});

test("a second tap opens the card at once, but not the second half of a double tap", async ({
  page,
}) => {
  await openWith(page, THREE_STAGES);
  await page.clock.runFor(700);
  await go(page, "1-1");
  await go(page, "1-1");
  await page.clock.runFor(100);
  await expect(card(page)).toHaveCount(0);
  await page.clock.runFor(600);
  await expect(card(page)).toHaveCount(0);
  await go(page, "1-1");
  await expect(card(page, "1-1")).toBeVisible();
  await expect(walking(page)).toHaveCount(0);
  // They are there, so the next tap opens it at once too.
  await closeCard(page);
  await go(page, "1-1");
  await expect(card(page, "1-1")).toBeVisible();
});

test("a double tap does not press Mulai", async ({ page }) => {
  await openWith(page, THREE_STAGES);
  await page.clock.runFor(700);
  await go(page, "1-1");
  await go(page, "1-1");
  await page.clock.runFor(3100);
  await expect(card(page, "1-1")).toBeVisible();
  await expect(page.getByLabel(/pelanggan terlayani$/)).toHaveCount(0);
});

test("another stage on the way gives only the card of that one", async ({ page }) => {
  await openWith(page, THREE_STAGES);
  await page.clock.runFor(700);
  await go(page, "1-1");
  await page.clock.runFor(500);
  await go(page, "1-3");
  await page.clock.runFor(2000);
  await expect(card(page, "1-3")).toBeVisible();
  await closeCard(page);
  await page.clock.runFor(3000);
  await expect(card(page)).toHaveCount(0);
});

test("the sign takes the child to the end of the road, and in at the start of the next", async ({
  page,
}) => {
  await openWith(page, ["1-1", "1-2", "1-3", "1-4", "2-1"]);
  await page.clock.runFor(700);
  await button(page, /^Kembali ke Dunia 1$/).tap();
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
  const newest = await feet(page);
  await page.clock.runFor(700);
  await button(page, /^Buka Pasar/).tap();
  await page.clock.runFor(1000);
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
  expect(await feet(page)).toBeGreaterThan(newest + 30);
  // 2.3 s from 1-4 to the sign.
  await page.clock.runFor(1600);

  await expect(page.getByRole("region", { name: "Dunia 2: Pasar" })).toBeVisible();
  const entrance = await feet(page);
  await page.clock.runFor(3000);
  await expect(walking(page)).toHaveCount(0);
  const there = await feet(page);
  expect(there).toBeGreaterThan(entrance + 60);
  await expect(hand(page)).toBeVisible();

  await page.clock.runFor(700);
  await button(page, /^Kembali ke Dunia 1$/).tap();
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
  expect(Math.abs((await feet(page)) - newest)).toBeLessThan(2);
});

test.describe("without a service worker", () => {
  // It would fetch past the route.
  test.use({ serviceWorkers: "block" });

  test("pictures that do not download still open the card", async ({ page }) => {
    let refused = 0;
    await page.route("**/*-walk-*.webp", (route) => {
      refused++;
      return route.abort();
    });
    await openWith(page, THREE_STAGES);
    await page.clock.runFor(700);
    await go(page, "1-1");
    await page.clock.runFor(2000);
    await expect(card(page, "1-1")).toBeVisible();
    expect(refused).toBeGreaterThan(0);
  });

  // Holds back the pictures of the walk, until what it gives back is called.
  async function holdPictures(page: Page) {
    const { promise: late, resolve: send } = Promise.withResolvers<void>();
    await page.route("**/*-walk-*.webp", async (route) => {
      await late;
      await route.continue();
    });
    return send;
  }

  test("pictures that are not there a second after the tap open the card then, once", async ({
    page,
  }) => {
    const send = await holdPictures(page);
    await openWith(page, THREE_STAGES, "/", false);
    await page.clock.runFor(700);
    await go(page, "1-1");
    await page.clock.runFor(900);
    await expect(card(page)).toHaveCount(0);
    await page.clock.runFor(200);
    await expect(card(page, "1-1")).toBeVisible();
    await expect(walking(page)).toHaveCount(0);
    const loaded = page.waitForResponse(/-walk-.*\.webp$/);
    send();
    await loaded;
    await page.clock.runFor(500);
    await closeCard(page);
    await page.clock.runFor(3000);
    await expect(card(page)).toHaveCount(0);
    await expect(walking(page)).toHaveCount(0);
  });

  test("pictures within that second start the walk then, at its own speed", async ({ page }) => {
    const send = await holdPictures(page);
    await openWith(page, THREE_STAGES, "/", false);
    await page.clock.runFor(700);
    await go(page, "1-1");
    await page.clock.runFor(500);
    await expect(walking(page)).toHaveCount(0);
    send();
    await expect(async () => {
      await page.clock.runFor(16);
      await expect(walking(page)).toHaveCount(1, { timeout: 100 });
    }).toPass({ intervals: [100] });
    // All of its 2.9 s, not sped up to make up for the wait.
    await page.clock.runFor(2500);
    await expect(card(page)).toHaveCount(0);
    await page.clock.runFor(500);
    await expect(card(page, "1-1")).toBeVisible();
  });

  // Holds back the script of World 2, so its map is on the way while the one before stays up.
  async function holdWorld2(page: Page) {
    const { promise: late, resolve: send } = Promise.withResolvers<void>();
    await page.route(/\/assets\/market-[\w-]{8}\.js$/, async (route) => {
      await late;
      await route.continue();
    });
    return send;
  }
  const region = (page: Page, world: string) => page.getByRole("region", { name: world });
  const PASSED = WORLDS.flat();

  test("Back during a walk to a stage opens no card", async ({ page }) => {
    const send = await holdWorld2(page);
    // Main leads to World 3, which has not loaded World 2.
    await openWith(page, PASSED.slice(0, 11), "/", false);
    await page.clock.runFor(700);
    await stageButton(page, "3-1").tap();
    await page.clock.runFor(500);
    await button(page, /^Kembali ke Dunia 2$/).tap();
    await page.clock.runFor(3000);
    await expect(card(page)).toHaveCount(0);
    send();
    await expect(region(page, "Dunia 2: Pasar")).toBeVisible();
    await expect(card(page)).toHaveCount(0);
  });

  test("Back during the walk to the sign opens the world before, not the next", async ({
    page,
  }) => {
    const send = await holdWorld2(page);
    // Main leads to World 4, and Back to World 3 with its sign open.
    await openWith(page, PASSED, "/", false);
    await page.clock.runFor(700);
    await button(page, /^Kembali ke Dunia 3$/).tap();
    await expect(region(page, "Dunia 3: Toko Roti")).toBeVisible();
    await page.clock.runFor(700);
    await button(page, /^Buka Minimarket/).tap();
    await page.clock.runFor(500);
    await button(page, /^Kembali ke Dunia 2$/).tap();
    await page.clock.runFor(3000);
    await expect(region(page, "Dunia 3: Toko Roti")).toBeVisible();
    send();
    await expect(region(page, "Dunia 2: Pasar")).toBeVisible();
  });
});

test("Enter on a stage opens its card, and the focus goes back to the stage", async ({ page }) => {
  await openWith(page, THREE_STAGES);
  await page.clock.runFor(700);
  await stageButton(page, "1-1").focus();
  await page.keyboard.press("Enter");
  await page.clock.runFor(3100);
  await expect(card(page, "1-1")).toBeVisible();
  await expect(button(page, /^Mulai$/)).toBeFocused();
  await page.clock.runFor(700);
  // Not Escape: WebKit under Playwright does not close a dialog with it.
  await button(page, /^Tutup$/).focus();
  await page.keyboard.press("Enter");
  await expect(card(page)).toHaveCount(0);
  await expect(stageButton(page, "1-1")).toBeFocused();
});

for (const [look, address, reducedMotion] of [
  ["reduced motion", "/", "reduce"],
  ["2D", "/?look=2d", "no-preference"],
] as const) {
  test.describe(look, () => {
    test.use({ contextOptions: { reducedMotion } });

    test(`${look} opens the card and the next map at once, with no walk`, async ({ page }) => {
      const pictures: Array<string> = [];
      page.on("request", (request) => {
        if (/-walk-.*\.webp$/.test(request.url())) {
          pictures.push(request.url());
        }
      });
      await openWith(page, ["1-1", "1-2", "1-3", "1-4", "2-1"], address);
      await page.clock.runFor(700);
      await button(page, /^Kembali ke Dunia 1$/).tap();
      await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
      await page.clock.runFor(700);
      await go(page, "1-1");
      await expect(card(page, "1-1")).toBeVisible();
      await closeCard(page);
      await button(page, /^Buka Pasar/).tap();
      await expect(page.getByRole("region", { name: "Dunia 2: Pasar" })).toBeVisible();
      expect(pictures).toEqual([]);
    });
  });
}

test("World 5 in 2D is the village picture, with no walk and nothing that moves", async ({
  page,
}) => {
  const asked: Array<string> = [];
  page.on("request", (request) => {
    if (/-(walk|life)-.*\.webp$/.test(request.url())) {
      asked.push(request.url());
    }
  });
  const passed = [1, 2, 3, 4].flatMap((world) => [1, 2, 3, 4].map((stage) => `${world}-${stage}`));
  await openWith(page, [...passed, "5-1"], "/?look=2d");
  await expect(page.locator(".map-village img")).toBeVisible();
  await page.clock.runFor(700);
  await page.getByRole("button", { name: /^\S+ 5-1,/ }).tap();
  await expect(card(page, "5-1")).toBeVisible();
  await expect(page.locator(".map-life")).toHaveCount(0);
  expect(asked).toEqual([]);
});
