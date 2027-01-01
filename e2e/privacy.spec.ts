import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { tapWhenReady } from "./play";

// The title line has links of the same names as the card for parents.
const inSettings = (page: Page, name: string) =>
  page.getByRole("dialog").getByRole("link", { name });
const playButton = (page: Page) => page.getByRole("button", { name: "Main", exact: true });
const titleLink = (page: Page, name: string) => page.getByRole("link", { name, exact: true });

test("a parent opens the privacy page from the settings and goes back", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await tapWhenReady(page, page.getByRole("button", { name: "Pengaturan" }));
  await tapWhenReady(page, page.getByRole("button", { name: "Untuk orang tua" }));

  await inSettings(page, "Privasi").tap();
  await expect(page).toHaveURL("/privasi");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Privasi di Laris Manis");
  await expect(page.locator("script")).toHaveCount(0);
  await expect(page.getByText("dikelola oleh Dimas Rangga")).toBeVisible();
  await expect(page.getByRole("link", { name: "contact@rangga.site" })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("[");

  await page.goBack();
  await expect(page.getByRole("button", { name: "Main", exact: true })).toBeVisible();
});

test("a parent reads about the game, without script, and opens the privacy page", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await tapWhenReady(page, page.getByRole("button", { name: "Pengaturan" }));

  await inSettings(page, "Tentang").tap();
  await expect(page).toHaveURL("/tentang");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tentang Laris Manis");
  await expect(page.locator("script")).toHaveCount(0);
  for (const picture of await page.getByRole("img").all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).not.toHaveJSProperty("naturalWidth", 0);
  }
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("link", { name: "apa yang disimpan game ini" }).tap();
  await expect(page).toHaveURL("/privasi");
});

// The longest settings dialog: an iPhone in Safari gets two notes.
test.describe("on an iPhone", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  });

  for (const [width, height] of [
    [640, 360],
    [667, 331],
  ] as const) {
    test(`the settings dialog fits at ${width} x ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.clock.install();
      await page.goto("/");
      await tapWhenReady(page, page.getByRole("button", { name: "Pengaturan" }));
      await expect(page.getByRole("button", { name: "Untuk orang tua" })).toBeInViewport({
        ratio: 0.99,
      });
      // Not 1: the scaled card gives 0.9999999 in Chromium.
      await expect(inSettings(page, "Tentang")).toBeInViewport({ ratio: 0.99 });
      // Past the card's own opening transition.
      await expect(page.getByRole("dialog")).toBeInViewport({ ratio: 1 });
    });
  }
});

test("a parent opens the terms from the title, goes on to privacy, and back to the game", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await tapWhenReady(page, titleLink(page, "Ketentuan"));
  await expect(page).toHaveURL("/ketentuan");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ketentuan Laris Manis");
  await expect(page.locator("script")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "contact@rangga.site" })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("link", { name: "Baca Privasi di Laris Manis" }).tap();
  await expect(page).toHaveURL("/privasi");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("link", { name: "Baca Ketentuan Laris Manis" }).tap();
  await expect(page).toHaveURL("/ketentuan");
  await page.getByRole("link", { name: "Kembali ke game" }).first().tap();
  await expect(playButton(page)).toBeVisible();
});

for (const [width, height] of [
  [320, 640],
  [390, 844],
] as const) {
  test(`both pages read in a phone held upright, ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ["/privasi", "/ketentuan"]) {
      await page.goto(path);
      const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(wider, path).toBeLessThanOrEqual(0);
    }
  });
}

// The two links of the title line: 48px both ways at real size, on the screen, on top, and on no
// other thing to tap.
const lineFaults = (page: Page) =>
  page.evaluate(() => {
    const links = [...document.querySelectorAll(".title-legal a")];
    const others = [...document.querySelectorAll(".title button")];
    if (links.length !== 2 || others.length !== 3) {
      return ["missing"];
    }
    return links.flatMap((link) => {
      const r = link.getBoundingClientRect();
      const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
      const covers = others.some((other) => {
        const o = other.getBoundingClientRect();
        return o.left < r.right && r.left < o.right && o.top < r.bottom && r.top < o.bottom;
      });
      const inside = r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
      const large = Math.min(r.width, r.height) >= 47.5;
      return large && inside && !covers && link.contains(at)
        ? []
        : [`${link.textContent}: ${JSON.stringify(r)}`];
    });
  });

// The last three are upright, where the game is drawn sideways.
for (const [width, height] of [
  [640, 360],
  [667, 331],
  [844, 390],
  [932, 430],
  [1024, 768],
  [390, 844],
  [375, 553],
  [320, 568],
] as const) {
  test(`the title line fits and can be tapped at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.clock.install();
    // A phone that cannot lock landscape, as iPhone Safari.
    await page.addInitScript(() => {
      Object.assign(Element.prototype, { requestFullscreen: undefined });
      Object.defineProperty(ScreenOrientation.prototype, "lock", {
        configurable: true,
        value: undefined,
      });
    });
    await page.goto("/");
    if (height > width) {
      await tapWhenReady(page, page.getByRole("dialog").getByRole("button", { name: "Main" }));
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    await expect(playButton(page)).toBeVisible();
    await expect.poll(() => lineFaults(page)).toEqual([]);
  });
}

// Safari on a Mac reaches buttons and links with Option and Tab.
test("Tab goes from sign-in and Main to the title line, with a ring", async ({
  page,
  browserName,
}) => {
  const key = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.clock.install();
  await page.goto("/");
  await expect(page.locator("#loading")).toHaveCount(0);
  for (const control of [
    page.getByRole("button", { name: "Masuk" }),
    playButton(page),
    page.getByRole("button", { name: "Pengaturan" }),
    titleLink(page, "Ketentuan"),
    titleLink(page, "Privasi"),
  ]) {
    await page.keyboard.press(key);
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS("outline-style", "solid");
    await expect(control).toHaveCSS("outline-width", "3px");
  }
});
