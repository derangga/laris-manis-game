import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { tapWhenReady } from "./play";

test("a parent opens the privacy page from the settings and goes back", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await tapWhenReady(page, page.getByRole("button", { name: "Pengaturan" }));

  await page.getByRole("link", { name: "Privasi" }).tap();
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

  await page.getByRole("link", { name: "Tentang" }).tap();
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
      await expect(page.getByRole("link", { name: "Privasi" })).toBeInViewport({ ratio: 1 });
      // Not 1: the scaled card gives 0.9999999 in Chromium.
      await expect(page.getByRole("link", { name: "Tentang" })).toBeInViewport({ ratio: 0.99 });
      // Past the card's own opening transition.
      await expect(page.getByRole("dialog")).toBeInViewport({ ratio: 1 });
    });
  }
});
