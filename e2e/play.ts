// Plays as a child does: finds things by their Indonesian names and reads the prices.
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

// The buttons of a new screen or card ignore taps for 600 ms of game time.
export async function tapWhenReady(page: Page, button: Locator) {
  await expect(button).toBeVisible();
  await page.clock.runFor(700);
  await button.tap();
}

const served = (page: Page) => page.getByLabel(/pelanggan terlayani$/);

// `slip` types a wrong total first, which brings no money and clears the answer.
export async function serveCustomer(page: Page, { slip = false } = {}) {
  const hidden = page.getByRole("button", { name: /^Lihat harga / });
  const priced = page.getByRole("button", { name: /, harga \d+$/ });
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);

  // The items come when the customer has walked up, all at once.
  await expect(hidden.first()).toBeVisible();
  const count = await hidden.count();
  for (let left = count; left > 0; left--) {
    await hidden.first().tap();
    await expect(hidden).toHaveCount(left - 1);
  }
  await expect(priced).toHaveCount(count);

  let total = 0;
  for (const item of await priced.all()) {
    total += Number((await item.getAttribute("aria-label"))!.match(/\d+$/)![0]);
  }
  const answer = async (sum: number) => {
    for (const digit of String(sum)) {
      await page.getByRole("button", { name: digit, exact: true }).tap();
    }
    await page.getByRole("button", { name: "Cek jumlah" }).tap();
  };
  const money = page.getByRole("button", { name: "Ambil uang" });
  if (slip) {
    await answer(total + 1);
    await page.clock.runFor(1000);
    await expect(money).toHaveCount(0);
  }
  await answer(total);
  await money.tap();
  await expect(served(page)).toHaveAccessibleName(new RegExp(`^${before + 1} dari `));
  // They walk off and the next one walks up.
  await page.clock.runFor(4000);
}

export async function passShift(page: Page) {
  const [, target] = (await served(page).getAttribute("aria-label"))!.match(/dari (\d+)/)!;
  for (let i = 0; i < Number(target); i++) {
    await serveCustomer(page);
  }
  await endShift(page);
}

// Lets the time run out. A jump fires the game's timer once, then the goodbyes need their frames.
export async function endShift(page: Page) {
  await page.clock.fastForward("03:00");
  await page.clock.runFor(6000);
}
