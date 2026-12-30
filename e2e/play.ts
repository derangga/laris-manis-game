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
  const left = await hidden.count();
  const count = left + (await priced.count());
  for (let more = left; more > 0; more--) {
    await hidden.first().tap();
    await expect(hidden).toHaveCount(more - 1);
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

// The first tray of those that make `room` together.
const leading = (sizes: Array<number>, room: number): number =>
  sizes.findIndex(
    (size, i) => size === room || (size < room && leading(sizes.slice(i + 1), room - size) >= 0),
  );

// Fills each box to 10 from what the trays say, and gives back how many there were.
export async function packBoxes(page: Page) {
  const trays = page.getByRole("button", { name: /^Loyang isi / });
  await expect(trays.first()).toBeVisible();
  const box = page.getByRole("group", { name: /^Kotak/ });
  const boxes = (await box.getAttribute("aria-label"))!.includes("dari 2") ? 2 : 1;
  let boxed = "";
  for (let left = boxes; left > 0; left--) {
    for (let room = 10; room > 0;) {
      const held = await trays.evaluateAll((all) =>
        all.map((one) => {
          const [, size, kind] = one.ariaLabel!.match(/(\d+) (.+)$/)!;
          return { size: Number(size), kind: kind! };
        }),
      );
      // In a wedding order one tray holds the other kind, too few for a box.
      const piecesOf = (kind: string) =>
        held.reduce((sum, tray) => sum + (tray.kind === kind ? tray.size : 0), 0);
      boxed ||= held.find(({ kind }) => piecesOf(kind) >= 10)!.kind;
      const sizes = held.map(({ size, kind }) => (kind === boxed ? size : Infinity));
      const at = leading(sizes, room);
      await trays.nth(at).tap();
      await expect(trays).toHaveCount(sizes.length - 1);
      room -= sizes[at]!;
    }
    await expect(box).toHaveAccessibleName(/penuh$/);
    // It stays green for a second.
    await page.clock.runFor(1100);
  }
  return boxes;
}

// One customer of the bakery: the boxes if the order is large, the price of one, the pieces times it, the note, and the change.
export async function serveBread(page: Page) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  const hidden = page.getByRole("button", { name: /, lihat harga satu$/ });
  const trays = page.getByRole("button", { name: /^Loyang isi / });
  await expect(trays.or(hidden).first()).toBeVisible();
  if ((await trays.count()) > 0) {
    await packBoxes(page);
  }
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
  await giveChange(page, total, before);
}

// One customer of the minimarket who needs no price looked up: a scan of each, the bundle's pieces
// times its price, each other price added to that, the note, and the change.
export async function serveBasket(page: Page) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  const unscanned = page.getByRole("button", { name: /^Pindai / });
  await expect(unscanned.first()).toBeVisible();
  for (let left = await unscanned.count(); left > 0; left--) {
    await unscanned.first().tap();
    await expect(unscanned).toHaveCount(left - 1);
  }
  const names = await page
    .getByRole("button", { name: /, harga (satu )?\d+$/ })
    .evaluateAll((all) => all.map((one) => one.ariaLabel ?? ""));
  let total = 0;
  for (const name of names) {
    // Only the bundle's name starts with how many there are.
    total += Number(name.match(/^\d+/)?.[0] ?? 1) * Number(name.match(/\d+$/)![0]);
    await typeTotal(page, total);
    await page.clock.runFor(1000);
  }
  await giveChange(page, total, before);
}

// One customer of the hypermarket: a scan of each, the discount first, each other price added to that,
// the note, and the change.
export async function serveDeal(page: Page) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  const unscanned = page.getByRole("button", { name: /^Pindai / });
  await expect(unscanned.first()).toBeVisible();
  for (let left = await unscanned.count(); left > 0; left--) {
    await unscanned.first().tap();
    await expect(unscanned).toHaveCount(left - 1);
  }
  const [first, ...others] = await page
    .getByRole("button", { name: /, harga (satu )?\d+/ })
    .evaluateAll((all) => all.map((one) => one.ariaLabel ?? ""));
  const answer = async (sum: number) => {
    await typeTotal(page, sum);
    await page.clock.runFor(1000);
  };
  // Its free pieces are named already while Nenek explains them.
  const bundle = first!.match(/^(\d+) .*harga satu (\d+)(, \d+ gratis)?$/);
  let total: number;
  if (bundle) {
    // Each third piece is free: the pieces to pay for come first.
    const paid = Number(bundle[1]) - Math.floor(Number(bundle[1]) / 3);
    await answer(paid);
    total = paid * Number(bundle[2]);
  } else {
    total = Number(first!.match(/harga (\d+), setengah harga$/)![1]) / 2;
  }
  await answer(total);
  for (const name of others) {
    total += Number(name.match(/\d+$/)![0]);
    await answer(total);
  }
  await giveChange(page, total, before);
}

// One customer of a branch, whose pieces are in full boxes or are single: a scan of each, then each
// item's own sums (shells to coins, pieces times the price, the part that comes off and what is left)
// and the running total, the notes, and the change.
export async function serveBranch(page: Page) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  const unscanned = page.getByRole("button", { name: /^Pindai / });
  await expect(unscanned.first()).toBeVisible();
  for (let left = await unscanned.count(); left > 0; left--) {
    await unscanned.first().tap();
    await expect(unscanned).toHaveCount(left - 1);
  }
  const names = await page
    .getByRole("button", { name: /, (harga|diskon)\b.*\d/ })
    .evaluateAll((all) => all.map((one) => one.ariaLabel ?? ""));
  const answer = async (sum: number) => {
    await typeTotal(page, sum);
    await page.clock.runFor(1000);
  };
  let total = 0;
  for (const [at, name] of names.entries()) {
    const [, said, shells, percent] = name.match(
      /harga (?:satu )?(\d+)( kerang)?(?:, diskon (\d+)%)?$/,
    )!;
    // 5 shells are 1.
    const price = shells ? Number(said) / 5 : Number(said);
    if (shells) {
      await answer(price);
    }
    const [, boxes, loose = 0] = name.match(/^(\d+) kotak (?:dan (\d+) )?/) ?? [];
    const count = boxes ? Number(boxes) * 10 + Number(loose) : Number(name.match(/^\d+/)?.[0] ?? 1);
    const worth = percent ? price - (price * Number(percent)) / 100 : price * count;
    if (percent) {
      await answer(price - worth);
      if (percent !== "50") {
        await answer(worth);
      }
    } else if (/^\d/.test(name)) {
      // Boxes with loose pieces: the boxes, the pieces, then both together.
      if (loose) {
        await answer(Number(boxes) * 10 * price);
        await answer(Number(loose) * price);
      }
      await answer(worth);
    }
    total += worth;
    if (at > 0) {
      await answer(total);
    }
  }
  await giveChange(page, total, before);
}

// From the open shift of a branch: serves, and lets the time run out. The last customer is patient for
// longer than one jump, so it takes two. A passed shift then has the report.
export async function shiftToReport(page: Page, customers: number) {
  await expect(page.locator(".shift-solid")).toBeVisible();
  for (let count = 0; count < customers; count++) {
    await serveBranch(page);
  }
  await endShift(page);
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Pesanan terbesar" })).toBeVisible();
}

export async function solveReport(page: Page) {
  const [sold = 0, cost = 0] = (await page.locator(".report-rows dd").allTextContents()).map(
    Number,
  );
  await typeTotal(page, sold - cost);
  await page.clock.runFor(1000);
}

// Takes the note and gives the change from the drawer. `before` is how many were served.
async function giveChange(page: Page, total: number, before: number) {
  // Two notes or more say so after the value.
  const note = page.getByRole("button", { name: /^Ambil uang \d+(, (dua|\d) lembar)?$/ });
  let left = Number((await note.getAttribute("aria-label"))!.match(/\d+/)![0]) - total;
  await note.tap();
  await page.clock.runFor(1500);
  const drawer = page.getByRole("button", { name: /^Ambil \d+/ });
  await expect(drawer.first()).toBeVisible();
  // It slides up in real time, which the game's clock does not move. A tap on the way can miss.
  await drawer.first().evaluate(async (slot) => {
    const sliding = slot.closest(".change-in")!.getAnimations();
    await Promise.all(sliding.map((slide) => slide.finished));
  });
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

// The total of one customer of the market, then their note, up to the open drawer. Gives back the
// change that is due.
export async function takeNote(page: Page) {
  const total = await checkPrices(page);
  await typeTotal(page, total);
  const note = page.getByRole("button", { name: /^Ambil uang \d+$/ });
  const paid = Number((await note.getAttribute("aria-label"))!.match(/\d+$/)![0]);
  await note.tap();
  await page.clock.runFor(1500);
  await expect(page.locator(".change-drawer")).toBeVisible();
  return paid - total;
}

// Puts `due` on the tray.
export async function fillTray(page: Page, due: number) {
  for (const value of [5, 2, 1]) {
    for (; due >= value; due -= value) {
      await page.getByRole("button", { name: new RegExp(`^Ambil ${value}(,|$)`) }).tap();
    }
  }
}

export async function serveMarket(page: Page) {
  const before = Number.parseInt((await served(page).getAttribute("aria-label"))!);
  await fillTray(page, await takeNote(page));
  await page.getByRole("button", { name: "Oke, beri kembalian", exact: true }).tap();
  await expect(served(page)).toHaveAccessibleName(new RegExp(`^${before + 1} dari `));
  await page.clock.runFor(4000);
}
