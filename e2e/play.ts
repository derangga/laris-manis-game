// Plays as a child does: finds things by their Indonesian names and reads the prices.
import { expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

// The buttons of a new screen or card ignore taps for 600 ms of game time.
export async function tapWhenReady(page: Page, button: Locator) {
  await expect(button).toBeVisible();
  await page.clock.runFor(700);
  await button.tap();
}

// From the title of an empty save to the first customer of 1-1.
export async function newPlayer(page: Page, story: () => Promise<void>) {
  const tap = (name: string) => tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await tap("Main");
  await story();
  await tap("Tala");
  await tap("Pilih Tala");
  await tap("Warung 1-1, main berikutnya, belum ada bintang");
  await tap("Mulai");
}

const served = (page: Page) => page.getByLabel(/pelanggan terlayani$/);

// Checks every price and gives back the total.
export async function checkPrices(page: Page) {
  const hidden = page.getByRole("button", { name: /^Lihat harga / });
  const priced = page.getByRole("button", { name: /, harga \d+$/ });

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
  return total;
}

export async function typeTotal(page: Page, sum: number) {
  for (const digit of String(sum)) {
    await page.getByRole("button", { name: digit, exact: true }).tap();
  }
  await page.getByRole("button", { name: "Oke, cek jumlah" }).tap();
}

// `slip` types a wrong total first, which brings no money and clears the answer.
export async function serveCustomer(page: Page, { slip = false } = {}) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  const total = await checkPrices(page);
  const money = page.getByRole("button", { name: "Ambil uang" });
  if (slip) {
    await typeTotal(page, total + 1);
    await page.clock.runFor(1000);
    await expect(money).toHaveCount(0);
  }
  await typeTotal(page, total);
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

// One customer of the bakery: the price of one, the pieces times it, the note, and the change.
export async function serveBread(page: Page) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  const hidden = page.getByRole("button", { name: /, lihat harga satu$/ });
  await expect(hidden.first()).toBeVisible();
  for (let left = await hidden.count(); left > 0; left--) {
    await hidden.first().tap();
    await expect(hidden).toHaveCount(left - 1);
  }
  const groups = await page
    .getByRole("button", { name: /, harga satu \d+$/ })
    .evaluateAll((all) => all.map((one) => one.ariaLabel ?? ""));
  const lines = groups.map((name) => {
    const [, count, price] = name.match(/^(\d+) .*harga satu (\d+)$/)!;
    return Number(count) * Number(price);
  });
  const total = lines.reduce((sum, line) => sum + line, 0);
  // Two kinds of bread are added up after each one.
  for (const sum of lines.length > 1 ? [...lines, total] : lines) {
    await typeTotal(page, sum);
    await page.clock.runFor(1000);
  }
  const note = page.getByRole("button", { name: /^Ambil uang \d+$/ });
  let left = Number((await note.getAttribute("aria-label"))!.match(/\d+$/)![0]) - total;
  await note.tap();
  await page.clock.runFor(1500);
  const drawer = page.getByRole("button", { name: /^Ambil \d+/ });
  await expect(drawer.first()).toBeVisible();
  const values = (await drawer.evaluateAll((all) => all.map((one) => one.ariaLabel ?? "")))
    .map((name) => Number(name.match(/\d+/)![0]))
    .toSorted((a, b) => b - a);
  for (const value of values) {
    for (; left >= value; left -= value) {
      await page.getByRole("button", { name: new RegExp(`^Ambil ${value}(,|$)`) }).tap();
    }
  }
  await page.getByRole("button", { name: "Oke, beri kembalian", exact: true }).tap();
  await expect(served(page)).toHaveAccessibleName(new RegExp(`^${before + 1} dari `));
  await page.clock.runFor(4000);
}
