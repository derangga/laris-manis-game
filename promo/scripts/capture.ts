// Films every shot of the promo from the real game into footage/, always the same customers and prices.
// The game must run on a dev server:
//   cd apps/web && bunx vite --port 5199 --strictPort
//   cd promo && bun scripts/capture.ts          (every shot)
//   cd promo && bun scripts/capture.ts sale     (the shots whose name starts with "sale")
import type { Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { BEAT_MS, film, freeze, openBrowser, openPage, skip, tap } from "./step";
import type { Camera, Size } from "./step";

const BASE = process.env.GAME ?? "http://localhost:5199";
// A phone held sideways, and a window that is almost square, where the game shows more sky and floor.
const PHONE: Size = { width: 844, height: 390, scale: 3 };
const TALL: Size = { width: 1000, height: 996, scale: 2 };
// The shape of the wide video.
const WIDE: Size = { width: 844, height: 475, scale: 3 };

type Shot = {
  url: string;
  sizes: Record<string, Size>;
  css?: string;
  before?: (page: Page) => Promise<void>;
  play: (camera: Camera) => Promise<void>;
};

const shift = (stage: string, seed = 42) => `/dev/shift?stage=${stage}&seed=${seed}`;
const both = { phone: PHONE, tall: TALL };
const phone = { phone: PHONE };
const arrive = (page: Page) => skip(page, 4);
const OK = "Oke, cek jumlah";

async function readTotal(page: Page) {
  const names = await page
    .getByRole("button", { name: /, harga \d+$/ })
    .evaluateAll((all) => all.map((one) => one.ariaLabel ?? ""));
  return names.reduce((sum, name) => sum + Number(name.match(/\d+$/)![0]), 0);
}

// Up to the customer who holds out the money, off camera.
async function addUp(page: Page) {
  await arrive(page);
  const hidden = page.getByRole("button", { name: /^Lihat harga / });
  for (let left = await hidden.count(); left > 0; left--) {
    await tap(page, /^Lihat harga /);
    await skip(page, 0.3);
  }
  const total = await readTotal(page);
  for (const digit of String(total)) {
    await tap(page, digit);
  }
  await tap(page, OK);
  await skip(page, 1.5);
  return total;
}

// Types the answer of the sum on the receipt, such as "42 : 2 =", from a beat on, and says it is ready.
async function solve({ page, until }: Camera, from: number, ok: number) {
  const text = await page.locator("body").innerText();
  const [, left, sign, right] = text.match(/(\d+) ([×:]) (\d+) =/)!;
  const answer = sign === "×" ? Number(left) * Number(right) : Number(left) / Number(right);
  console.log(`${left} ${sign} ${right} = ${answer}`);
  for (const [at, digit] of [...String(answer)].entries()) {
    await until(from + at);
    await tap(page, digit);
  }
  await until(ok);
  await tap(page, OK);
}

// One item, and then the sum that it puts on the receipt.
const oneItem = (stage: string, item: RegExp): Shot => ({
  url: shift(stage),
  sizes: phone,
  before: arrive,
  play: async (camera) => {
    await camera.until(1.5);
    await tap(camera.page, item);
    await camera.until(3);
    await solve(camera, 3.5, 5.5);
    await camera.until(9);
  },
});

// Each city stays for 6 beats: time for what the customer says, and then a price.
const city = (stage: string): Shot => ({
  url: shift(stage),
  sizes: phone,
  before: arrive,
  play: async ({ page, until }) => {
    await until(2.5);
    await tap(page, /^Pindai /);
    await until(7.5);
  },
});

// Three stars on beats 0 to 2 and the gold one on beat 3, not as fast as in the game.
const stars = (css: string): Shot => ({
  url: `${shift("1-4")}&result=gold`,
  sizes: { wide: WIDE },
  css: `.result-buttons { display: none !important } ${css}`,
  before: async (page) => {
    await page.evaluate((beat) => {
      for (const star of document.querySelectorAll<HTMLElement>("[style*='animation-delay']")) {
        const order = Number.parseFloat(star.style.animationDelay) / 0.22;
        star.style.animationDelay = `${(order * beat) / 1000}s`;
      }
    }, BEAT_MS);
  },
  play: async ({ until }) => until(9),
});

const SHOTS: Record<string, Shot> = {
  // 7 + 5. The prices come on beats 0 and 2, and the answer on beat 8, where the song drops.
  quiz: {
    url: shift("1-3"),
    sizes: both,
    css: ".lm-speech { visibility: hidden }",
    before: arrive,
    play: async ({ page, until }) => {
      await tap(page, /^Lihat harga /);
      await until(2);
      await tap(page, /^Lihat harga /);
      await until(7);
      await tap(page, "1");
      await until(7.5);
      await tap(page, "2");
      await until(8);
      await tap(page, OK);
      await until(11);
    },
  },
  title: {
    url: "/",
    sizes: both,
    css: ".title-stage, .title-legal, .title button { display: none !important }",
    // The loading screen fades.
    before: (page) => skip(page, 3),
    play: async ({ until }) => until(8),
  },
  // One whole sale: a price on every second beat, time to add them up, and then the sum. The first customer is the one of the quiz, so it is the second.
  sale: {
    url: shift("1-3"),
    sizes: both,
    before: async (page) => {
      await addUp(page);
      await tap(page, /^Ambil uang/);
      await arrive(page);
    },
    play: async ({ page, until }) => {
      const count = await page.getByRole("button", { name: /^Lihat harga / }).count();
      for (let beat = 0; beat < count; beat++) {
        await until(beat * 2);
        await tap(page, /^Lihat harga /);
      }
      const total = await readTotal(page);
      console.log(`sale: ${count} items, ${total}`);
      for (const [at, digit] of [...String(total)].entries()) {
        await until(8 + at);
        await tap(page, digit);
      }
      await until(10.5);
      await tap(page, OK);
      await until(12.5);
      await tap(page, /^Ambil uang/);
      await until(17);
    },
  },
  // 7 is paid with a 10, so 3 goes back: a 2 and a 1.
  market: {
    url: shift("2-3", 13),
    sizes: phone,
    before: async (page) => {
      await addUp(page);
      await tap(page, /^Ambil uang/);
      await skip(page, 2);
    },
    play: async ({ page, until }) => {
      await until(2.5);
      await tap(page, /^Ambil 2(,|$)/);
      await until(4);
      await tap(page, /^Ambil 1(,|$)/);
      await until(5.5);
      await tap(page, "Oke, beri kembalian");
      await until(9);
    },
  },
  bakery: oneItem("3-2", /lihat harga satu$/),
  minimarket: {
    url: shift("4-3"),
    sizes: phone,
    before: arrive,
    play: async (camera) => {
      const { page, until } = camera;
      await until(1);
      await tap(page, /^Layani antrean kanan/);
      // They need two beats to walk up.
      await until(3.5);
      await tap(page, /^Pindai /);
      await until(4.5);
      await solve(camera, 5, 6.75);
      await until(9);
    },
  },
  hypermarket: oneItem("5-3", /^Pindai tas/),
  bandung: city("6-1"),
  yogya: city("6-2"),
  bali: city("6-3"),
  jakarta: city("6-4"),
  // The wide video shows the whole screen. The tall one has the board above the shop, each filmed alone.
  "stars-all": stars(""),
  "stars-board": stars(".result-stage > .lm-abs, .result-sign { display: none }"),
  "stars-shop": stars(".result-board, .result-rope, .result-sign { display: none }"),
};

const [wanted = ""] = process.argv.slice(2);
const todo = Object.entries(SHOTS)
  .filter(([name]) => name.startsWith(wanted))
  .flatMap(([name, shot]) =>
    Object.entries(shot.sizes).map(([kind, size]) => ({ name: `${name}-${kind}`, shot, size })),
  );
mkdirSync("footage", { recursive: true });
const browser = await openBrowser();
const failed: Array<string> = [];

async function worker() {
  for (let next; (next = todo.shift());) {
    const { name, shot, size } = next;
    const began = Date.now();
    const page = await openPage(browser, size, {
      version: 1,
      player: "tala",
      progress: {},
      failsInARow: {},
      settings: { timer: true, sound: false, music: false },
      profileId: null,
    });
    try {
      await page.goto(BASE + shot.url);
      await page.locator("canvas").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await freeze(page);
      if (shot.css) {
        await page.addStyleTag({ content: shot.css });
      }
      await shot.before?.(page);
      const frames = await film(page, `footage/${name}.mp4`, shot.play);
      console.log(`${name}: ${frames} frames in ${((Date.now() - began) / 1000).toFixed(0)} s`);
    } catch (error) {
      failed.push(name);
      console.error(`${name}: ${String(error).split("\n")[0]}`);
      await page.screenshot({ path: `footage/${name}-failed.png` });
    }
    await page.context().close();
  }
}

await Promise.all([worker(), worker(), worker()]);
await browser.close();
if (failed.length) {
  throw new Error(`Not filmed: ${failed.join(", ")}`);
}
