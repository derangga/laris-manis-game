// Every large still picture is as sharp as the screen, and a page asks for only one of its two sizes.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { tapWhenReady } from "./play";

// The map is as high as the screen, so on a tablet it is much wider than the screen and needs more pixels.
const SCREENS = [
  { name: "a phone", width: 844, height: 390, ratio: 3, large: false, largeMap: false },
  { name: "a tablet", width: 1180, height: 820, ratio: 2, large: false, largeMap: true },
  { name: "a computer", width: 1512, height: 860, ratio: 2, large: true, largeMap: true },
  { name: "a monitor", width: 1920, height: 950, ratio: 1, large: false, largeMap: false },
];

const tap = (page: Page, name: string) =>
  tapWhenReady(page, page.getByRole("button", { name, exact: true }));

// How far the widest picture on the screen is stretched. `srcset` changes naturalWidth, so the file is
// measured by itself. Infinity while a picture is missing or not there yet.
const stretched = (page: Page) =>
  page.evaluate(async () => {
    const wide = [...document.images].filter(
      (image) => image.getBoundingClientRect().width >= innerWidth * 0.9,
    );
    if (!wide.length || wide.some((image) => !image.complete || !image.naturalWidth)) {
      return Infinity;
    }
    const all = wide.map(async (image) => {
      const file = Object.assign(new Image(), { src: image.currentSrc });
      await file.decode();
      return (image.getBoundingClientRect().width * devicePixelRatio) / file.naturalWidth;
    });
    return Math.max(...(await Promise.all(all)));
  });

for (const { name, width, height, ratio, large, largeMap } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: ratio });

    test("the title, the story, the choice and the map are sharp", async ({ page }) => {
      const asked = new Set<string>();
      page.on("request", (request) => {
        const picture = /\/((?:village|story-\d|choose|warung)(?:-large)?)-[\w-]{8}\.webp$/.exec(
          request.url(),
        )?.[1];
        if (picture) {
          asked.add(picture);
        }
      });
      await page.clock.install();
      await page.goto("/");
      await expect(page.locator(".title-picture")).toBeVisible();
      const sharp = () => expect.poll(() => stretched(page)).toBeLessThan(1.1);
      await sharp();
      await tap(page, "Main");
      for (let picture = 1; picture < 4; picture++) {
        await sharp();
        await tap(page, "Lanjut");
      }
      await sharp();
      await tap(page, "Lanjut");
      await expect(page.locator(".choose-shop")).toBeVisible();
      await sharp();
      await tap(page, "Tala");
      await tap(page, "Pilih Tala");
      await expect(page.getByRole("button", { name: /^Warung 1-1/ })).toBeVisible();
      await sharp();

      const names = ["choose", "story-1", "story-2", "story-3", "story-4", "village"];
      expect([...asked].toSorted()).toEqual([
        ...names.map((one) => (large ? `${one}-large` : one)),
        largeMap ? "warung-large" : "warung",
      ]);
    });
  });
}
