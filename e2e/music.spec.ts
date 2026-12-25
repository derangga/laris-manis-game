// Which music is on, told from the notes the sequencer places: nothing listens.
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { endShift, passShift, serveCustomer, tapWhenReady } from "./play";

type Heard = Array<{ at: number; shake: boolean }>;
type Spy = { notes: Heard; duck: number; now: () => number };

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    const warned = message.type() === "warning" && message.text().includes("AudioContext");
    if (message.type() === "error" || warned) {
      errors.push(message.text());
    }
  });
  await page.addInitScript(() => {
    let context: BaseAudioContext | undefined;
    const spy: Spy = { notes: [], duck: 1, now: () => context?.currentTime ?? 0 };
    Object.assign(window, { spy });
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when) {
      context = this.context;
      // Only the sequencer gives a time: an effect starts at once.
      if (when !== undefined) {
        spy.notes.push({ at: when, shake: this.buffer!.duration < 0.2 });
      }
      start.call(this, when);
    };
    // The only ramps to 0.4 and back are the ones that lower the music for Nenek.
    const ramp = AudioParam.prototype.linearRampToValueAtTime;
    AudioParam.prototype.linearRampToValueAtTime = function (value, end) {
      if (Math.abs(value - 0.4) < 0.001) {
        spy.duck = 0.4;
      } else if (value === 1 && spy.duck !== 1 && end - spy.now() < 0.6) {
        spy.duck = 1;
      }
      return ramp.call(this, value, end);
    };
  });
  await page.clock.install();
  await page.goto("/?look=2d");
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string) => tapWhenReady(page, button(page, name));
const STAGE = /^Warung 1-1, /;

// The track of the last moments. The shaker tells warung from map by its tempo, and night has none.
const heard = (page: Page) =>
  page.evaluate(() => {
    const { notes, now } = (window as unknown as { spy: Spy }).spy;
    const time = now();
    const recent = notes.filter(({ at }) => at > time - 2.8 && at <= time);
    // A second without a note is silence: no track leaves such a hole.
    if (!recent.some(({ at }) => at > time - 1)) {
      return "none";
    }
    const shakes = recent.filter((note) => note.shake).map((note) => note.at);
    if (!shakes.length) {
      return recent.length >= 3 ? "night" : "?";
    }
    const gaps = shakes.slice(1).map((at, i) => at - shakes[i]!);
    const gap = Math.min(...gaps);
    if (gap < 0.8) {
      return "warung";
    }
    return gap < 2 ? "map" : "?";
  });
const hears = (page: Page, track: "warung" | "map" | "night" | "none") =>
  expect.poll(() => heard(page), { intervals: [200] }).toBe(track);
const duck = (page: Page) => page.evaluate(() => (window as unknown as { spy: Spy }).spy.duck);

async function startShift(page: Page) {
  await tapWhenReady(page, page.getByRole("button", { name: STAGE }));
  await tap(page, "Mulai");
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
}

async function toMap(page: Page) {
  await tap(page, "Main");
  await tap(page, "Lewati");
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
}

const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((hidden) => {
    for (const [key, value] of [
      ["hidden", hidden],
      ["visibilityState", hidden ? "hidden" : "visible"],
    ] as const) {
      Object.defineProperty(document, key, { configurable: true, value });
    }
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

// Wrong totals until Nenek helps.
async function needHelp(page: Page) {
  const hidden = page.getByRole("button", { name: /^Lihat harga / });
  await expect(hidden.first()).toBeVisible();
  for (let left = await hidden.count(); left > 0; left--) {
    await hidden.first().tap();
    await expect(hidden).toHaveCount(left - 1);
  }
  for (let i = 0; i < 2; i++) {
    await tap(page, "1");
    await button(page, "Oke, cek jumlah").tap();
  }
}

test("each screen has its music, and a pause and a hidden page have none", async ({ page }) => {
  await toMap(page);
  await hears(page, "map");
  await setHidden(page, true);
  await hears(page, "none");
  await setHidden(page, false);
  await hears(page, "map");
  await startShift(page);
  await hears(page, "warung");
  expect(await duck(page)).toBe(1);
  await needHelp(page);
  await expect.poll(() => duck(page)).toBe(0.4);

  await page.locator(".lm-pause").tap();
  await hears(page, "none");
  await tap(page, "Lanjut");
  await page.clock.runFor(2500);
  await hears(page, "warung");

  await setHidden(page, true);
  await hears(page, "none");
  await setHidden(page, false);
  // A hidden page paused the shift.
  await hears(page, "none");
  await tap(page, "Lanjut");
  await page.clock.runFor(2500);
  await hears(page, "warung");

  // Left in the middle of Nenek's help.
  await page.locator(".lm-pause").tap();
  await tap(page, "Peta");
  await hears(page, "map");
  expect(await duck(page)).toBe(1);

  await startShift(page);
  await hears(page, "warung");
  await page.locator(".lm-pause").tap();
  await tap(page, "Ulangi");
  await hears(page, "warung");

  // One customer is too few, so the warung closes. The clock starts when the guided one has left.
  await serveCustomer(page);
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
  await page.clock.runFor(1500);
  await hears(page, "night");
  await tap(page, "Coba lagi");
  await hears(page, "warung");
  await serveCustomer(page);
  await endShift(page);
  await page.clock.runFor(1500);
  await tap(page, "Peta");
  await hears(page, "map");
});

test("a result and the badge have no music, and Musik off has none", async ({ page }) => {
  await toMap(page);
  // Every other stage has 3 stars already, so the next pass earns the badge.
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem("larismanis.save")!);
    for (const stage of ["1-2", "1-3", "1-4", "1-5"]) {
      save.progress[stage] = { stars: 3, gold: false };
    }
    localStorage.setItem("larismanis.save", JSON.stringify(save));
  });
  await page.reload();
  await tap(page, "Main");
  await hears(page, "map");
  await startShift(page);
  await passShift(page);
  await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
  await hears(page, "none");
  await tap(page, "Main lagi");
  // With the badge due, the result leads to it.
  await expect(page.getByRole("heading", { name: /Jagoan Warung/ })).toBeVisible();
  await hears(page, "none");
  await page.reload();

  await tap(page, "Pengaturan");
  const settings = page.getByRole("dialog", { name: "Pengaturan" });
  await settings.getByRole("switch", { name: "Suara" }).tap();
  await hears(page, "map");
  await settings.getByRole("switch", { name: "Musik" }).tap();
  await hears(page, "none");
});
