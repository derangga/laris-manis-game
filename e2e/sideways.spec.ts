// A phone that cannot lock landscape, as iPhone Safari: the game is drawn sideways in a portrait
// window. Set SHOTS to a folder to keep a picture of every screen.
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { endShift, passShift, serveCustomer, tapWhenReady } from "./play";

const PHONE = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };
// Safari with its bars.
const SIZES = [PHONE, { width: 375, height: 553 }];

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  await page.setViewportSize(PHONE);
  await page.clock.install();
  // iPhone Safari has neither.
  await page.addInitScript(() => {
    Object.assign(Element.prototype, { requestFullscreen: undefined });
    Object.defineProperty(ScreenOrientation.prototype, "lock", {
      configurable: true,
      value: undefined,
    });
  });
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const turnScreen = (page: Page) => page.getByRole("dialog", { name: "Putar HP-mu untuk main" });
const game = (page: Page) => page.locator("#root");
const stage = (n: number) => new RegExp(`^Warung 1-${n}, `);

// From the turn-phone screen to the sideways title.
async function turnGame(page: Page) {
  await page.goto("/?look=2d");
  await tapWhenReady(page, turnScreen(page).getByRole("button", { name: "Main" }));
  await expect(turnScreen(page)).toHaveCount(0);
  await expect(game(page)).toHaveCSS("transform", /matrix/);
}

// Every button lies inside the window, clear of `inset`, and gets the tap at its middle.
async function complete(
  page: Page,
  scope: Locator,
  name: string,
  inset = { top: 0, right: 0, bottom: 0, left: 0 },
) {
  await expect(scope).toBeVisible();
  // The opening animations of screens and cards.
  await page.clock.runFor(1000);
  await expect(async () => {
    const bad = await scope.evaluate((element, inset) => {
      const found = [...element.querySelectorAll("button, a")].filter((b) => b.checkVisibility());
      if (!found.length) {
        return ["no button"];
      }
      return found.flatMap((b) => {
        const r = b.getBoundingClientRect();
        const inside =
          r.left >= inset.left - 1 &&
          r.top >= inset.top - 1 &&
          r.right <= innerWidth - inset.right + 1 &&
          r.bottom <= innerHeight - inset.bottom + 1;
        const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        if (inside && b.contains(at)) {
          return [];
        }
        const label = b.getAttribute("aria-label") ?? b.textContent;
        return [`${label}: ${JSON.stringify(r)}`];
      });
    }, inset);
    expect(bad, name).toEqual([]);
  }).toPass({ timeout: 10_000 });
  const folder = process.env.SHOTS;
  if (folder) {
    // CSS transitions run in real time, not on the test's clock.
    await page.waitForTimeout(400);
    const { width, height } = page.viewportSize()!;
    await page.screenshot({
      path: `${folder}/${test.info().project.name}-${width}x${height}-${name}.png`,
    });
  }
}

const dialog = (page: Page) => page.locator("dialog[open]");

async function chooseTala(page: Page) {
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
}

async function startShift(page: Page, n = 1) {
  await tap(page, stage(n));
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

for (const size of SIZES) {
  test(`every screen is complete and tappable at ${size.width} x ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await turnGame(page);
    await complete(page, game(page), "title");
    await tap(page, "Pengaturan");
    await complete(page, dialog(page), "settings");
    await tap(page, "Tutup");
    await tap(page, "Main");
    await complete(page, game(page), "opening");
    await tap(page, "Lewati");
    await complete(page, game(page), "choosing");
    await chooseTala(page);
    await complete(page, game(page), "map");
    await tap(page, stage(1));
    await complete(page, dialog(page), "stage-card");
    await tap(page, "Mulai");
    // The guided customer has no clock. It starts when they have left.
    await page.clock.runFor(5000);
    await complete(page, game(page), "shift");
    await page.locator(".lm-pause").tap();
    await complete(page, dialog(page), "pause");
    await tap(page, "Lanjut");
    await page.clock.runFor(3000);

    // Two shifts lost bring Nenek's help.
    await serveCustomer(page);
    await endShift(page);
    await complete(page, game(page), "result-failed");
    await tap(page, "Coba lagi");
    await page.clock.runFor(5000);
    await serveCustomer(page);
    await endShift(page);
    await tap(page, "Coba lagi");
    await complete(page, dialog(page), "help");
    await tap(page, "Coba sendiri");
    await page.locator(".lm-pause").tap();
    await tap(page, "Peta");

    // The rest timer does not stand in a sideways portrait window.
    await page.clock.fastForward("31:00");
    await complete(page, dialog(page), "message");
  });

  test(`the result, the closed screen and the badge at ${size.width} x ${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => {
      const passed = { stars: 3, gold: true };
      localStorage.setItem(
        "larismanis.save",
        JSON.stringify({
          version: 1,
          player: "tala",
          progress: { "1-1": passed, "1-2": passed, "1-3": passed },
          failsInARow: {},
          settings: { timer: true, sound: true, music: true },
          profileId: null,
        }),
      );
    });
    await turnGame(page);
    await tap(page, "Main");
    await startShift(page, 4);
    await passShift(page);
    await complete(page, game(page), "result-passed");
    await tap(page, "Lanjut");
    await complete(page, game(page), "badge");
  });
}

test("a turn to landscape keeps the shift, and a turn back asks nothing", async ({ page }) => {
  await turnGame(page);
  await tap(page, "Main");
  await tap(page, "Lewati");
  await chooseTala(page);
  await startShift(page);
  await page.clock.runFor(5000);
  await serveCustomer(page);

  // A canvas tap reveals the item, and the digits are typed by real taps.
  const hidden = page.getByRole("button", { name: /^Lihat harga / });
  await expect(hidden.first()).toBeVisible();
  for (let left = await hidden.count(); left > 0; left--) {
    await hidden.first().tap();
  }
  await tap(page, "7");

  const look = async () => ({
    items: await page.locator(".lm-item").evaluateAll((all) => all.map((b) => b.ariaLabel)),
    served: await page.getByLabel(/pelanggan terlayani$/).getAttribute("aria-label"),
    typed: await page.locator(".lm-receipt").textContent(),
  });
  const seconds = async () => {
    const label = await page.getByLabel(/^Sisa waktu/).getAttribute("aria-label");
    const [, m, s] = label!.match(/(\d+):(\d+)/)!;
    return Number(m) * 60 + Number(s);
  };
  const running = async () => {
    await expect(turnScreen(page)).toHaveCount(0);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.locator(".shift-count")).toHaveCount(0);
    const from = await seconds();
    await page.clock.runFor(3000);
    expect(from - (await seconds())).toBeGreaterThanOrEqual(2);
  };

  await running();
  for (const [size, transform] of [
    [LANDSCAPE, /^none$/],
    [PHONE, /matrix/],
    [LANDSCAPE, /^none$/],
    [PHONE, /matrix/],
  ] as const) {
    const before = { ...(await look()), time: await seconds() };
    await page.setViewportSize(size);
    await expect(game(page)).toHaveCSS("transform", transform);
    expect(await look()).toEqual({
      items: before.items,
      served: before.served,
      typed: before.typed,
    });
    expect(before.time - (await seconds())).toBeLessThanOrEqual(1);
    await running();
  }

  // A hidden page still pauses, and the card is turned with the game.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.evaluate(() => {
    delete (document as { visibilityState?: string }).visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await complete(page, dialog(page), "pause-after-hidden");
  await page.setViewportSize(LANDSCAPE);
  await expect(dialog(page)).toHaveCSS("rotate", "none");
});

test("a shift paused by portrait goes on with 3, 2, 1 when the game turns", async ({ page }) => {
  await page.setViewportSize(LANDSCAPE);
  await page.goto("/?look=2d");
  await tap(page, "Main");
  await tap(page, "Lewati");
  await chooseTala(page);
  await startShift(page);
  await page.setViewportSize(PHONE);
  await tapWhenReady(page, turnScreen(page).getByRole("button", { name: "Main" }));
  await expect(turnScreen(page)).toHaveCount(0);
  await expect(page.locator(".shift-count")).toHaveText("3");
  await page.clock.runFor(2500);
  await expect(page.locator(".shift-count")).toHaveCount(0);
  await serveCustomer(page);
});

test("a lock refused late turns nothing in a landscape window", async ({ page }) => {
  await page.goto("/?look=2d");
  // After the load: init scripts run in no set order.
  await page.evaluate(() => {
    Object.defineProperty(ScreenOrientation.prototype, "lock", {
      configurable: true,
      value: () =>
        new Promise((_, reject) => {
          setTimeout(reject, 5000);
        }),
    });
  });
  await tapWhenReady(page, turnScreen(page).getByRole("button", { name: "Main" }));
  await page.setViewportSize(LANDSCAPE);
  await expect(game(page)).not.toHaveClass(/sideways/);
  await page.clock.runFor(6000);
  await expect(game(page)).toHaveClass(/sideways/);
  await expect(game(page)).toHaveCSS("transform", "none");
});

test("where the lock works, portrait still blocks", async ({ page }) => {
  await page.goto("/?look=2d");
  await page.evaluate(() => {
    Object.defineProperty(ScreenOrientation.prototype, "lock", {
      configurable: true,
      value: () => Promise.resolve(),
    });
  });
  await tapWhenReady(page, turnScreen(page).getByRole("button", { name: "Main" }));
  await page.clock.runFor(1000);
  await expect(turnScreen(page)).toBeVisible();
  await expect(game(page)).not.toHaveClass(/sideways/);
});

test("nothing tappable is under the notch, in both directions", async ({ page }) => {
  await turnGame(page);
  // The game's left is the window's top, its right the bottom, its top the right.
  const insets = [
    { left: 47, right: 34, top: 0, bottom: 21 },
    { left: 34, right: 47, top: 20, bottom: 0 },
  ];
  const clear = async (name: string, scope: Locator) => {
    for (const safe of insets) {
      await page.evaluate((safe) => {
        for (const [side, px] of Object.entries(safe)) {
          document.getElementById("root")!.style.setProperty(`--safe-${side}`, `${px}px`);
        }
      }, safe);
      await complete(page, scope, `${name}-notch-${safe.left}`, {
        top: safe.left,
        bottom: safe.right,
        right: safe.top,
        left: safe.bottom,
      });
    }
  };
  await clear("title", game(page));
  await tap(page, "Main");
  await tap(page, "Lewati");
  await chooseTala(page);
  await clear("map", game(page));
  await startShift(page);
  await page.clock.runFor(1000);
  await clear("shift", game(page));
});
