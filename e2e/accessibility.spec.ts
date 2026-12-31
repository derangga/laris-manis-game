// axe on every screen of World 1, and stage 1-1 with only a keyboard.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import type { SaveData } from "../apps/web/src/save/check";
import {
  checkPrices,
  endShift,
  passShift,
  serveBasket,
  serveBread,
  serveCustomer,
  tapWhenReady,
  typeTotal,
} from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string | RegExp) => tapWhenReady(page, button(page, name));
const heading = (page: Page, name: string) => page.getByRole("heading", { name });

async function check(page: Page, screen: string) {
  // Past the entrances of the screen and of a card, which would be read half faded.
  await page.clock.runFor(1000);
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((one) => one.effect?.getTiming().iterations !== Infinity)
        .map((one) => one.finished),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations
    .filter(({ impact }) => impact === "serious" || impact === "critical")
    .map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`);
  expect.soft(bad, screen).toEqual([]);
}

const THREE = { stars: 3, gold: false } as const;

// A save that is there before the first visit of this tab.
async function start(page: Page, save: Partial<SaveData> = {}) {
  const text = JSON.stringify({
    version: 1,
    player: "tala",
    progress: {},
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    ...save,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), text);
  await page.goto("/");
}

async function play(page: Page, stage: string) {
  await tap(page, "Main");
  await tap(page, new RegExp(`^Warung ${stage}, `));
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

test("title, settings, opening and choosing", async ({ page }) => {
  await start(page, { player: null });
  await check(page, "title");
  await tap(page, "Pengaturan");
  await check(page, "settings");
  await tap(page, "Tutup");
  await tap(page, "Main");
  for (let picture = 1; picture <= 6; picture++) {
    await expect(page.getByRole("img", { name: `Bagian ${picture} dari 6` })).toBeVisible();
    await check(page, `opening ${picture}`);
    await tap(page, "Lanjut");
  }
  await expect(heading(page, "Kamu mau jadi siapa?")).toBeVisible();
  await check(page, "choosing");
  await tap(page, "Tala");
  await check(page, "chosen");
});

test("the maps and stage cards", async ({ page }) => {
  await start(page, {
    progress: {
      "1-1": { stars: 3, gold: true },
      "1-2": THREE,
      "1-3": THREE,
      "1-4": THREE,
      "2-1": THREE,
      "2-2": THREE,
      "2-3": THREE,
      "2-4": THREE,
      "3-1": THREE,
      "3-2": THREE,
      "3-3": THREE,
      "3-4": THREE,
      "4-1": THREE,
      "4-2": THREE,
      "4-3": THREE,
      "4-4": THREE,
      "5-1": THREE,
      "5-2": THREE,
      "5-3": THREE,
      "5-4": THREE,
    },
    seen: ["branches"],
  });
  await tap(page, "Main");
  await check(page, "branch map");
  await tap(page, /^Bandung 6-1, /);
  await check(page, "branch stage card");
  await tap(page, "Tutup");
  await tap(page, "Kembali ke Dunia 5");
  await check(page, "hypermarket map");
  await tap(page, /^Hypermarket 5-1, /);
  await check(page, "hypermarket stage card");
  await tap(page, "Tutup");
  await tap(page, "Kembali ke Dunia 4");
  await expect(button(page, "Buka Hypermarket")).toBeVisible();
  await check(page, "minimarket map");
  await tap(page, /^Minimarket 4-1, /);
  await check(page, "minimarket stage card");
  await tap(page, "Tutup");
  await tap(page, "Kembali ke Dunia 3");
  await check(page, "bakery map");
  await tap(page, /^Toko Roti 3-1, /);
  await check(page, "bakery stage card");
  await tap(page, "Tutup");
  await tap(page, "Kembali ke Dunia 2");
  await check(page, "market map");
  await tap(page, /^Pasar 2-1, /);
  await check(page, "market stage card");
  await tap(page, "Tutup");
  await tap(page, "Kembali ke Dunia 1");
  await expect(button(page, "Buka Pasar")).toBeVisible();
  await check(page, "map");
  await tap(page, /^Warung 1-1, /);
  await check(page, "stage card");
});

test("a shift with its guide, money, pause and countdown", async ({ page }) => {
  await start(page);
  await play(page, "1-1");
  await page.clock.runFor(1000);
  await check(page, "guide");
  await typeTotal(page, await checkPrices(page));
  await check(page, "money");
  await tap(page, "Jeda");
  await check(page, "pause");
  await tap(page, "Lanjut");
  await expect(page.locator(".shift-count")).toBeVisible();
  await check(page, "countdown");
});

test("Nenek's hint and blocks, without a timer", async ({ page }) => {
  await start(page, {
    progress: { "1-1": THREE },
    settings: { timer: false, sound: false, music: false },
  });
  await play(page, "1-2");
  await page.clock.runFor(1000);
  const total = await checkPrices(page);
  await typeTotal(page, total + 1);
  await typeTotal(page, total + 1);
  await check(page, "hint");
  await typeTotal(page, total + 1);
  await expect(page.getByText("Ketik ")).toBeVisible();
  await check(page, "blocks");
});

// 1-1 asks for 2 customers to pass and 4 for the target.
for (const [name, served, slips, title] of [
  ["1 star", 2, 0, "Lulus!"],
  ["2 stars", 4, 2, "Hebat sekali!"],
  ["3 stars", 4, 1, "Laris manis!"],
] as const) {
  test(`the result with ${name}`, async ({ page }) => {
    await start(page);
    await play(page, "1-1");
    for (let i = 0; i < served; i++) {
      await serveCustomer(page, { slip: i < slips });
    }
    await endShift(page);
    await expect(heading(page, title)).toBeVisible();
    await check(page, name);
  });
}

test("the gold result and the badge", async ({ page }) => {
  await start(page, { progress: { "1-1": THREE, "1-2": THREE, "1-3": THREE } });
  await play(page, "1-4");
  await passShift(page);
  await expect(page.getByRole("img", { name: "Bintang emas", exact: true })).toBeVisible();
  await check(page, "gold");
  await tap(page, "Lanjut");
  await expect(heading(page, "Jagoan Warung!")).toBeVisible();
  await check(page, "badge");
});

test("the closed shop and Nenek's help", async ({ page }) => {
  await start(page, { progress: { "1-1": THREE }, failsInARow: { "1-2": 1 } });
  await play(page, "1-2");
  await endShift(page);
  await expect(heading(page, "Besok kita coba lagi!")).toBeVisible();
  await check(page, "closed");
  await tap(page, "Coba lagi");
  await check(page, "help");
});

// The bakery, with the market and the warung behind it.
const BAKERY = {
  "1-1": THREE,
  "1-2": THREE,
  "1-3": THREE,
  "1-4": THREE,
  "2-1": THREE,
  "2-2": THREE,
  "2-3": THREE,
  "2-4": THREE,
} as const;

async function playBakery(page: Page) {
  await tap(page, "Main");
  await expect(page.getByRole("region", { name: /^Dunia / })).toBeVisible();
  // With every star there, Main leads on to the minimarket.
  if (await button(page, "Kembali ke Dunia 3").isVisible()) {
    await tap(page, "Kembali ke Dunia 3");
  }
  await tap(page, /^Toko Roti 3-1, /);
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

test("the bakery's result and badge", async ({ page }) => {
  await start(page, {
    progress: {
      ...BAKERY,
      "3-1": { stars: 2, gold: false },
      "3-2": THREE,
      "3-3": THREE,
      "3-4": THREE,
    },
    // With World 3 passed, Main leads to World 4. Its scene has its own tests, in scene.spec.ts.
    seen: ["minimarket"],
  });
  await playBakery(page);
  // 3-1 asks for 4 customers to reach the target.
  for (let i = 0; i < 4; i++) {
    await serveBread(page);
  }
  await endShift(page);
  await expect(heading(page, "Laris manis!")).toBeVisible();
  await check(page, "bakery result");
  await tap(page, "Lanjut");
  await expect(heading(page, "Jagoan Toko Roti!")).toBeVisible();
  await check(page, "bakery badge");
});

test("the bakery's closed shop", async ({ page }) => {
  await start(page, { progress: BAKERY, seen: ["bakery"] });
  await playBakery(page);
  // The guided customer comes before the clock starts.
  await serveBread(page);
  await endShift(page);
  await expect(heading(page, "Besok kita coba lagi!")).toBeVisible();
  await check(page, "bakery closed");
});

// The minimarket, with the three worlds before it.
const MINIMARKET = {
  ...BAKERY,
  "3-1": THREE,
  "3-2": THREE,
  "3-3": THREE,
  "3-4": THREE,
} as const;

async function playMinimarket(page: Page) {
  await tap(page, "Main");
  await tap(page, /^Minimarket 4-1, /);
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

test("the minimarket's result and badge", async ({ page }) => {
  await start(page, {
    progress: {
      ...MINIMARKET,
      "4-1": { stars: 2, gold: false },
      "4-2": THREE,
      "4-3": THREE,
      "4-4": THREE,
    },
    // The scene of World 5 has its own tests, in scene.spec.ts.
    seen: ["hypermarket"],
  });
  // With every stage passed, Main leads on to the hypermarket.
  await tap(page, "Main");
  await tap(page, "Kembali ke Dunia 4");
  await tap(page, /^Minimarket 4-1, /);
  await tap(page, "Mulai");
  // 4-1 asks for 3 customers to reach the target.
  for (let i = 0; i < 3; i++) {
    await serveBasket(page);
  }
  await endShift(page);
  await expect(heading(page, "Laris manis!")).toBeVisible();
  await check(page, "minimarket result");
  await tap(page, "Lanjut");
  await expect(heading(page, "Jagoan Minimarket!")).toBeVisible();
  await check(page, "minimarket badge");
});

test("the minimarket's closed shop", async ({ page }) => {
  await start(page, { progress: MINIMARKET, seen: ["minimarket"] });
  await playMinimarket(page);
  // The guided customer comes before the clock starts.
  await serveBasket(page);
  await endShift(page);
  await expect(heading(page, "Besok kita coba lagi!")).toBeVisible();
  await check(page, "minimarket closed");
});

test("Nenek's message about a damaged save", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("larismanis.save", "{"));
  await page.goto("/");
  await expect(page.getByRole("dialog")).toBeVisible();
  await check(page, "damaged");
});

test("Nenek's messages about saving and resting", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error("full");
    };
  });
  await page.goto("/");
  await tap(page, "Main");
  await tap(page, "Lewati");
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
  await expect(page.getByRole("dialog")).toBeVisible();
  await check(page, "cannot save");
  await tap(page, "Oke");
  await page.clock.fastForward("30:00");
  await expect(page.getByRole("dialog")).toBeVisible();
  await check(page, "rest");
});

test("the turn-phone screen, sideways mode and the privacy page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("dialog")).toBeVisible();
  await check(page, "turn the phone");
  // A browser that cannot lock landscape draws the game sideways.
  await page.evaluate(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error("no"));
    Object.defineProperty(screen, "orientation", { value: undefined });
  });
  await page.clock.runFor(700);
  await page.getByRole("dialog").getByRole("button", { name: "Main" }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await check(page, "sideways");
  await page.goto("/privasi");
  await check(page, "privacy");
});

// Safari on a Mac reaches buttons with Option and Tab. WebKit on Linux, as in CI, does it with Tab.
const needsOption = (page: Page) =>
  process.platform === "darwin" && page.context().browser()!.browserType().name() === "webkit";

async function tabTo(page: Page, name: string | RegExp) {
  const target = button(page, name).first();
  await expect(target).toBeVisible();
  const key = needsOption(page) ? "Alt+Tab" : "Tab";
  for (let i = 0; i < 30; i++) {
    if (await target.and(page.locator(":focus")).count()) {
      return;
    }
    await page.keyboard.press(key);
  }
  throw new Error(`Tab does not reach ${String(name)}`);
}

// A screen that takes the focus to be read has no ring. A control has one.
async function focusIsSeen(page: Page) {
  await expect(page.locator(":focus")).toBeInViewport();
  // In one read, because a screen that arrives takes the focus from the button.
  const ring = await page.evaluate(() => {
    const at = document.activeElement!;
    const { outlineWidth, outlineStyle } = getComputedStyle(at);
    return at.matches("button") ? `${outlineWidth} ${outlineStyle}` : "3px solid";
  });
  expect(ring).toBe("3px solid");
}

async function enter(page: Page, name: string | RegExp) {
  // Past the guard of a new screen, which starts when the screen has arrived.
  await expect(button(page, name).first()).toBeVisible();
  await page.clock.runFor(700);
  await tabTo(page, name);
  await page.keyboard.press("Enter");
  await page.clock.runFor(100);
  await focusIsSeen(page);
}

// A digit and Escape are the keys that used to bring the ring on after a tap.
const outline = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);

test("a tap leaves no ring for a digit or Escape, and Tab brings one", async ({ page }) => {
  await start(page, { progress: { "1-1": THREE } });
  await tap(page, "Main");
  await tap(page, /^Warung 1-2, /);
  await expect(button(page, "Mulai")).toBeFocused();
  await page.keyboard.press("5");
  await expect(button(page, "Mulai")).toHaveCSS("outline-style", "none");

  await page.keyboard.press(needsOption(page) ? "Alt+Tab" : "Tab");
  await focusIsSeen(page);
  expect(await outline(page)).toBe("solid");

  await tap(page, "Tutup");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("Escape");
  expect(await outline(page)).toBe("none");
});

test("pause, Lanjut and a digit show no ring", async ({ page }) => {
  await start(page);
  await play(page, "1-1");
  await page.clock.runFor(1000);
  await tap(page, "Jeda");
  await tap(page, "Lanjut");
  await expect(page.locator(".shift-count")).toBeVisible();
  await page.keyboard.press("5");
  expect(await outline(page)).toBe("none");
});

test("stage 1-1 from the title to the map with only the keyboard", async ({ page }) => {
  await page.goto("/");
  await enter(page, "Main");
  for (let picture = 1; picture <= 6; picture++) {
    await enter(page, "Lanjut");
  }
  await enter(page, "Tala");
  await enter(page, "Pilih Tala");
  await enter(page, /^Warung 1-1, /);
  await enter(page, "Mulai");

  const served = page.getByLabel(/pelanggan terlayani$/);
  const money = button(page, "Ambil uang");
  // Two customers pass 1-1.
  for (let customer = 1; customer <= 2; customer++) {
    const hidden = page.getByRole("button", { name: /^Lihat harga / });
    await expect(hidden.first()).toBeVisible();
    let total = 0;
    while (await hidden.count()) {
      await tabTo(page, /^Lihat harga /);
      await page.keyboard.press("Space");
      await focusIsSeen(page);
      total += Number((await page.locator(":focus").getAttribute("aria-label"))!.match(/\d+$/)![0]);
    }
    // The first one by the keys of the pad, the second by the digit keys.
    for (const digit of String(total)) {
      if (customer === 1) {
        await enter(page, digit);
      } else {
        await page.keyboard.press(digit);
      }
    }
    await page.clock.runFor(700);
    await tabTo(page, "Oke, cek jumlah");
    // The money takes the focus from the button that went off, and a held key does not take it.
    await page.keyboard.down("Enter");
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    await expect(money).toBeFocused();
    await focusIsSeen(page);
    await page.keyboard.press("Enter");
    await expect(served).toHaveAccessibleName(new RegExp(`^${customer} dari `));
    await focusIsSeen(page);
    await page.clock.runFor(4000);
  }

  await endShift(page);
  await focusIsSeen(page);
  await enter(page, "Lanjut");
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeFocused();
});
