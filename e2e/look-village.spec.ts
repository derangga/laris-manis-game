import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import {
  checkPrices,
  endShift,
  fillTray,
  newPlayer,
  serveCustomer,
  serveMarket,
  takeNote,
  tapWhenReady,
  typeTotal,
  passShift,
  serveBasket,
  serveBread,
} from "./play";

// The service worker would answer for the network, which these tests watch.
test.use({ serviceWorkers: "block" });

declare global {
  // Every WebGL drawing that the page made, in order.
  var drawings: Array<WebGL2RenderingContext>;
  // How wide each picture of the ground was that a drawing was given.
  var floors: Array<number>;
  // How many draw calls WebGL got.
  var calls: number;
}

let errors: Array<string>;
let models: Array<string>;
// The sharp floors that the page asked for.
let sharp: Array<string>;

test.beforeEach(async ({ page }) => {
  // Without a graphics card the processor draws every frame of the fake clock.
  test.slow();
  errors = [];
  models = [];
  sharp = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // The browser's own line for a request that a test fails on purpose.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  page.on("request", (request) => {
    const [, model] = request.url().match(/([a-z]+(?:-people)?)-[\w-]{8}\.glb$/) ?? [];
    if (model) {
      models.push(model);
    }
    const [, floor] = request.url().match(/([a-z]+-ground(?:-large)?)-[\w-]{8}\.webp$/) ?? [];
    if (floor) {
      sharp.push(floor);
    }
  });
  await page.addInitScript(() => {
    globalThis.drawings = [];
    globalThis.floors = [];
    globalThis.calls = 0;
    const webgl = globalThis.WebGL2RenderingContext?.prototype;
    for (const name of ["drawElements", "drawArrays", "drawArraysInstanced"] as const) {
      const draw = webgl?.[name] as ((...asked: Array<unknown>) => void) | undefined;
      if (draw) {
        Object.assign(webgl, {
          [name](this: WebGL2RenderingContext, ...asked: Array<unknown>) {
            globalThis.calls++;
            draw.apply(this, asked);
          },
        });
      }
    }
    const give = globalThis.WebGL2RenderingContext?.prototype.texStorage3D;
    if (give) {
      WebGL2RenderingContext.prototype.texStorage3D = function (...asked) {
        // All the other pictures are 512 wide.
        if (asked[3] !== 512) {
          globalThis.floors.push(asked[3]);
        }
        give.apply(this, asked);
      };
    }
    const { getContext } = HTMLCanvasElement.prototype;
    Object.assign(HTMLCanvasElement.prototype, {
      getContext(this: HTMLCanvasElement, ...asked: Parameters<typeof getContext>) {
        const made = getContext.apply(this, asked);
        if (made && asked[0] === "webgl2") {
          const gl = made as WebGL2RenderingContext;
          globalThis.drawings = [...new Set([...globalThis.drawings, gl])];
        }
        return made;
      },
    });
  });
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const passed = { stars: 3, gold: false };
// Stages 1-1 to 1-3 are passed, and `more`. Goes to the map. `late`: the test holds the model back.
async function start(page: Page, address: string, more = {}, late = false) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": passed, "1-2": passed, "1-3": passed, ...more },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
    seen: ["bakery"],
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto(address);
  if (late) {
    // The loading screen waits 8 s for the model.
    await page.clock.fastForward(8000);
  }
  await tapWhenReady(page, page.getByRole("button", { name: "Main", exact: true }));
}

async function openFromMap(page: Page, stage: RegExp) {
  await tapWhenReady(page, page.getByRole("button", { name: stage }));
  await tapWhenReady(page, page.getByRole("button", { name: "Mulai", exact: true }));
}

async function open(page: Page, stage: RegExp, address = "/") {
  await start(page, address);
  await openFromMap(page, stage);
}

// The hand on the money is in the page only in 3D: in 2D the canvas draws it.
const handInPage = (page: Page) => page.locator(".shift-hand");
// The village behind the title or a result.
const village = (page: Page) => page.locator(".village canvas");
const drawings = (page: Page) =>
  page.evaluate(() =>
    globalThis.drawings.map((gl) => ({
      size: [gl.canvas.width, gl.canvas.height],
      lost: gl.isContextLost(),
    })),
  );
const served = (page: Page, count: number) =>
  page.getByLabel(`${count} dari 4 pelanggan terlayani`);
const floors = (page: Page) => page.evaluate(() => globalThis.floors);
// The note while a shop downloads, and Nenek's cards for one that cannot open.
const note = (page: Page) =>
  page.getByRole("status").filter({ hasText: "Sebentar, tokonya disiapkan dulu." });
const cannot = (page: Page) =>
  page.getByRole("dialog", { name: /^Gambarnya belum bisa muncul di sini\./ });
const offline = (page: Page) =>
  page.getByRole("dialog", { name: /^Internetnya putus\. Kamu tetap bisa main di warung\./ });
const offlineWarung = (page: Page) =>
  page.getByRole("dialog", { name: /^Internetnya putus\. Yuk, coba lagi\./ });
const again = (page: Page) =>
  tapWhenReady(page, page.getByRole("button", { name: "Coba lagi", exact: true }));
const withoutWebGL2 = (page: Page) =>
  page.addInitScript(() => Reflect.deleteProperty(window, "WebGL2RenderingContext"));

test("stage 1-2 is played in the village, from the first customer to the result", async ({
  page,
}) => {
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  expect(models).toEqual(["village"]);
  // The model's own ground, and in its place the sharp one of a phone.
  await expect.poll(() => floors(page)).toEqual([1536, 3072]);
  expect(sharp).toEqual(["village-ground"]);
  // The second one gets a wrong total first.
  for (const slip of [false, true, false, false]) {
    await serveCustomer(page, { slip });
  }
  await expect(served(page, 4)).toBeVisible();
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Laris manis!" })).toBeVisible();
  // The same drawing goes on, as wide as the screen, and the 2D Nenek is not there too.
  await expect(village(page)).toBeVisible();
  const box = await village(page).boundingBox();
  expect(box).toEqual({ x: 0, y: 0, width: 844, height: 390 });
  await expect(page.locator(".result-nenek")).toHaveCount(0);
  // A screen with 1 pixel per point gets 2 too.
  const ratio = await page.evaluate(() => Math.max(devicePixelRatio, 2));
  expect(await drawings(page)).toEqual([{ size: [844 * ratio, 390 * ratio], lost: false }]);
  await tapWhenReady(page, page.getByRole("button", { name: "Lanjut", exact: true }));
  await expect(page.getByRole("button", { name: /^Warung 1-2/ })).toBeVisible();
  // On the map it takes one pixel.
  await expect.poll(() => drawings(page)).toEqual([{ size: [1, 1], lost: false }]);
});

test("the evening comes in the village, also after the phone dropped the graphics", async ({
  page,
  browserName,
}) => {
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  await endShift(page);
  await expect(page.getByRole("heading", { name: "Besok kita coba lagi!" })).toBeVisible();
  await expect(page.getByText("Tutup", { exact: true })).toBeVisible();
  // An empty picture makes a small file.
  const detail = async () => {
    await page.clock.runFor(100);
    return (await page.screenshot({ clip: { x: 640, y: 180, width: 204, height: 100 } })).length;
  };
  await page.clock.runFor(2000);
  const whole = await detail();
  await page.evaluate(() => {
    const [gl] = globalThis.drawings;
    const extension = gl!.getExtension("WEBGL_lose_context")!;
    Object.assign(globalThis, { bringBack: () => extension.restoreContext() });
    extension.loseContext();
  });
  await expect.poll(async () => (await drawings(page))[0]).toMatchObject({ lost: true });
  // Safari keeps the last picture.
  if (browserName === "chromium") {
    await expect.poll(detail).toBeLessThan(whole / 2);
  }
  await page.evaluate("bringBack()");
  await expect.poll(detail).toBeGreaterThan(whole * 0.8);

  await tapWhenReady(page, page.getByRole("button", { name: "Coba lagi", exact: true }));
  await expect(served(page, 0)).toBeVisible();
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  expect((await drawings(page)).length).toBe(1);
  expect(models).toEqual(["village"]);
});

test("a stage of the bakery takes the memory of the village, and World 1 is 3D again after", async ({
  page,
}) => {
  const tap = (name: string) => tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  const play = async (stage: RegExp) => {
    await openFromMap(page, stage);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  };
  // Main leads to the bakery.
  await start(page, "/", {
    "1-4": passed,
    "2-1": passed,
    "2-2": passed,
    "2-3": passed,
    "2-4": passed,
  });
  await tap("Kembali ke Dunia 2");
  await tap("Kembali ke Dunia 1");
  await play(/^Warung 1-2/);
  await tap("Jeda");
  await tap("Peta");
  await tap("Buka Pasar");
  await tap("Buka Toko Roti");
  await play(/^Toko Roti 3-1/);
  await expect(page.locator(".shift-solid")).toBeVisible();
  expect((await drawings(page)).filter(({ lost }) => !lost)).toHaveLength(1);
  await tap("Jeda");
  await tap("Peta");
  await tap("Kembali ke Dunia 2");
  await tap("Kembali ke Dunia 1");
  await play(/^Warung 1-2/);
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  await endShift(page);
  await expect(village(page)).toBeVisible();
  expect((await drawings(page)).at(-1)).toMatchObject({ lost: false });
});

test("3D comes to the title without a jump", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const late = Promise.withResolvers<void>();
  await page.route("**/*.glb", async (route) => {
    await late.promise;
    await route.continue();
  });
  await page.goto("/");
  // Past the loading screen, which waits 8 s for the model.
  await page.clock.fastForward(8000);
  await expect(page.locator("#loading")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Main", exact: true })).toBeVisible();
  await expect
    .poll(() =>
      page.locator(".title-picture").evaluate((image: HTMLImageElement) => image.complete),
    )
    .toBe(true);
  // The shop, without the logo, on a phone and on a tablet.
  const shop = async () => {
    const pictures: Array<string> = [];
    for (const [width, height] of [
      [844, 390],
      [1024, 768],
    ] as const) {
      await page.setViewportSize({ width, height });
      // The page follows a frame later.
      await expect
        .poll(() => page.locator(".title-picture").boundingBox())
        .toMatchObject({ width, height });
      await page.clock.runFor(500);
      const clip = { x: width * 0.6, y: height * 0.2, width: width * 0.4, height: height * 0.7 };
      pictures.push((await page.screenshot({ clip })).toString("base64"));
    }
    return pictures;
  };
  const before = await shop();
  await expect(village(page)).toHaveCount(0);
  late.resolve();
  await expect(village(page)).toBeVisible();
  // The fade runs in real time.
  await page.locator(".title-fade").evaluate(async (fade) => {
    await Promise.all(fade.getAnimations().map((animation) => animation.finished));
  });
  const after = await shop();
  // The mean difference of a color, of 255. It is 4 to 5 now, and about 10 when one is a pixel off.
  const differences = await page.evaluate(
    async ([before, after]) => {
      const read = async (picture: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const { width, height } = image;
        const canvas = document.createElement("canvas");
        Object.assign(canvas, { width, height });
        const pen = canvas.getContext("2d")!;
        pen.drawImage(image, 0, 0);
        return pen.getImageData(0, 0, width, height).data;
      };
      return Promise.all(
        before!.map(async (picture, i) => {
          const [a, b] = await Promise.all([read(picture), read(after![i]!)]);
          return a.reduce((sum, value, at) => sum + Math.abs(value - b[at]!), 0) / a.length;
        }),
      );
    },
    [before, after],
  );
  for (const difference of differences) {
    expect(difference).toBeGreaterThan(0);
    expect(difference).toBeLessThan(8);
  }
});

test("a phone without WebGL2 keeps the picture, asks for no model and is told in World 1", async ({
  page,
}) => {
  await withoutWebGL2(page);
  await page.goto("/");
  await expect(page.locator(".title-picture")).toBeVisible();
  await open(page, /^Warung 1-2/);
  await expect(cannot(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  expect(models).toEqual([]);
  await tapWhenReady(page, page.getByRole("button", { name: "Oke", exact: true }));
  await expect(page.getByRole("button", { name: /^Warung 1-2/ })).toBeVisible();
});

test("Nenek guides a new player through the first customer in the village", async ({ page }) => {
  await page.goto("/");
  await newPlayer(page, () =>
    tapWhenReady(page, page.getByRole("button", { name: "Lewati", exact: true })),
  );
  const hand = handInPage(page);
  const items = page.getByRole("button", { name: /^Lihat harga / });
  await expect(page.locator(".shift-guide")).toContainText("Ketuk barangnya, yuk.");
  // The tip of its finger is on the first item, and then on the second.
  const pointsAt = async (item: { x: number; y: number; width: number; height: number }) => {
    const box = (await hand.boundingBox())!;
    expect(box.x + 14.5).toBeGreaterThan(item.x);
    expect(box.x + 14.5).toBeLessThan(item.x + item.width);
    expect(box.y + 3).toBeGreaterThan(item.y);
    expect(box.y + 3).toBeLessThan(item.y + item.height);
  };
  await pointsAt((await items.first().boundingBox())!);
  const second = (await items.nth(1).boundingBox())!;
  await items.first().tap();
  await expect(page.locator(".shift-guide")).toContainText("Nah, sekarang yang ini.");
  await pointsAt(second);

  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  await expect(hand).toHaveCount(0);
  await serveCustomer(page, { slip: true });
  await expect(served(page, 2)).toBeVisible();
  expect(models).toEqual(["village"]);
});

test("without the sharp floor a shift of 1-1 opens and draws on the model's own", async ({
  page,
}) => {
  await page.route("**/village-ground*.webp", (route) => route.abort());
  await open(page, /^Warung 1-1/);
  await serveCustomer(page);
  await expect(page.getByLabel(/^1 dari \d+ pelanggan terlayani$/)).toBeVisible();
  expect(sharp).toEqual(["village-ground"]);
  expect(await floors(page)).toEqual([1536]);
  const [drawn] = await drawings(page);
  expect(drawn!.lost).toBe(false);
  expect(drawn!.size[0]).toBeGreaterThan(1);
});

test("the rush of 1-3 is served in the village", async ({ page }) => {
  await open(page, /^Warung 1-3/);
  for (let count = 1; count <= 2; count++) {
    await serveCustomer(page);
    await expect(page.getByLabel(`${count} dari 5 pelanggan terlayani`)).toBeVisible();
  }
  expect(models).toEqual(["village"]);
});

test("an order of five items is served in the village", async ({ page }) => {
  await open(page, /^Warung 1-4/);
  await serveCustomer(page);
  await expect(page.getByLabel("1 dari 3 pelanggan terlayani")).toBeVisible();
  expect(models).toEqual(["village"]);
});

test("the address of 2D asks for no model", async ({ page }) => {
  await page.goto("/?look=2d");
  await expect(page.locator(".title-nenek")).toBeVisible();
  await expect(page.locator(".title-picture")).toHaveCount(0);
  await open(page, /^Warung 1-2/, "/?look=2d");
  await expect(served(page, 0)).toBeVisible();
  await expect(handInPage(page)).toHaveCount(0);
  await endShift(page);
  await expect(page.locator(".result-nenek")).toBeVisible();
  await expect(village(page)).toHaveCount(0);
  expect(models).toEqual([]);
  expect(sharp).toEqual([]);
});

test("a village that does not download shows Nenek's card, and Coba lagi plays in 3D", async ({
  page,
}) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".title-picture")).toBeVisible();
  await open(page, /^Warung 1-2/);
  await expect(offlineWarung(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  await page.unroute("**/*.glb");
  await again(page);
  await expect(page.locator(".shift-solid")).toBeVisible();
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
});

test("a village that is late is waited for with a note, and then the shift is 3D", async ({
  page,
}) => {
  const late = Promise.withResolvers<void>();
  await page.route("**/*.glb", async (route) => {
    await late.promise;
    await route.continue();
  });
  await start(page, "/", {}, true);
  await openFromMap(page, /^Warung 1-2/);
  await page.clock.runFor(10_000);
  await expect(note(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  late.resolve();
  await expect(page.locator(".shift-solid")).toBeVisible();
  await expect(note(page)).toHaveCount(0);
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  expect(models).toEqual(["village"]);
});

// Main leads to the market once World 1 is passed. 2-1 has its guide only until it is passed.
const market = { "1-4": passed, "2-1": passed };
// The drawings of the market's street, people and goods.
const drawingsOf = (page: Page) => {
  const asked: Array<string> = [];
  page.on("request", (request) => {
    if (/\/market-drawings-[\w-]+\.js$/.test(request.url())) {
      asked.push(request.url());
    }
  });
  return asked;
};
// What the flat look puts over its canvas while change is given.
const flatNote = (page: Page) => page.locator(".change-note");
const flatHand = (page: Page) => page.locator(".change-hand");

async function openMarket(page: Page, stage = /^Pasar 2-2/, address = "/", more = {}) {
  await start(page, address, { ...market, ...more });
  await openFromMap(page, stage);
  await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  // The lines for a screen reader do not make it higher, or it could be scrolled.
  const shift = page.locator(".shift");
  expect(await shift.evaluate((it) => it.scrollHeight - it.clientHeight)).toBe(0);
}

// The market asks for the village model again, which the browser has by then.
const asked = () => [...new Set(models)].toSorted();

const mapFromPause = async (page: Page) => {
  await tapWhenReady(page, page.getByRole("button", { name: "Jeda" }));
  await tapWhenReady(page, page.getByRole("button", { name: "Peta", exact: true }));
};

// The pieces that lie on the tray, or that left it for the hand.
const coinsOnTray = (page: Page) =>
  page.locator(".change-piece").evaluateAll((all) =>
    all.map((one) => {
      const { opacity, transform } = getComputedStyle(one);
      return { opacity, transform };
    }),
  );

test("the market downloads on the World 1 map once 1-4 is passed, and World 1 stays in", async ({
  page,
}) => {
  // Without all the stars no badge comes in between.
  await start(page, "/", { "1-1": { stars: 1, gold: false } });
  await openFromMap(page, /^Warung 1-4/);
  await passShift(page);
  expect(asked()).toEqual(["village"]);
  await tapWhenReady(page, page.getByRole("button", { name: "Lanjut", exact: true }));
  await expect(page.getByRole("region", { name: "Dunia 1: Warung" })).toBeVisible();
  await expect.poll(asked).toEqual(["market", "market-people", "village"]);
  // Only downloaded: World 1 goes on in the same drawing.
  await openFromMap(page, /^Warung 1-1/);
  await expect(served(page, 0)).toBeVisible();
  const drawn = await drawings(page);
  expect(drawn).toHaveLength(1);
  expect(drawn[0]!.lost).toBe(false);
  // On the map it had one pixel.
  expect(drawn[0]!.size[0]).toBeGreaterThan(1);
});

test("the market is played in the village, from the first customer to the result with change", async ({
  page,
}) => {
  const flat = drawingsOf(page);
  await openMarket(page);
  const label = (await page.getByLabel(/pelanggan terlayani$/).getAttribute("aria-label"))!;
  const target = Number(label.match(/dari (\d+)/)![1]);
  for (let count = 0; count < target; count++) {
    const due = await takeNote(page);
    await expect(flatNote(page)).toHaveCount(0);
    await fillTray(page, due);
    await page.getByRole("button", { name: "Oke, beri kembalian", exact: true }).tap();
    await expect(flatHand(page)).toHaveCount(0);
    await page.clock.runFor(4000);
  }
  await endShift(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(village(page)).toBeVisible();
  await expect(page.locator(".result-nenek")).toHaveCount(0);
  // The title's village gave its memory back.
  expect((await drawings(page)).filter(({ lost }) => !lost)).toHaveLength(1);
  expect(asked()).toEqual(["market", "market-people", "village"]);
  expect(flat).toEqual([]);
});

test("the rush of 2-4 is served in the village", async ({ page }) => {
  await openMarket(page, /^Pasar 2-4/, "/", { "2-2": passed, "2-3": passed });
  for (let count = 1; count <= 3; count++) {
    await serveMarket(page);
  }
  await expect(page.getByLabel(/^3 dari \d+ pelanggan terlayani$/)).toBeVisible();
  await expect(flatHand(page)).toHaveCount(0);
  expect(asked()).toEqual(["market", "market-people", "village"]);
});

test("village, market and village again leave one drawing", async ({ page }) => {
  const tap = (name: string) => tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  const play = async (stage: RegExp) => {
    await openFromMap(page, stage);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
    const alive = (await drawings(page)).filter(({ lost }) => !lost);
    expect(alive).toHaveLength(1);
    await mapFromPause(page);
  };
  await start(page, "/", market);
  await play(/^Pasar 2-2/);
  for (let again = 0; again < 5; again++) {
    await tap("Kembali ke Dunia 1");
    await play(/^Warung 1-2/);
    await tap("Buka Pasar");
    await play(/^Pasar 2-2/);
  }
});

test("the market comes back after the phone dropped the graphics", async ({
  page,
  browserName,
}) => {
  await openMarket(page);
  await takeNote(page);
  const detail = async () => {
    await page.clock.runFor(100);
    return (await page.screenshot({ clip: { x: 100, y: 80, width: 400, height: 120 } })).length;
  };
  const whole = await detail();
  // The market's drawing, which came after the title's.
  await page.evaluate(() => {
    const gl = globalThis.drawings.at(-1)!;
    const extension = gl.getExtension("WEBGL_lose_context")!;
    Object.assign(globalThis, { bringBack: () => extension.restoreContext() });
    extension.loseContext();
  });
  await expect.poll(async () => (await drawings(page)).at(-1)).toMatchObject({ lost: true });
  if (browserName === "chromium") {
    await expect.poll(detail).toBeLessThan(whole / 2);
  }
  await page.evaluate("bringBack()");
  await expect.poll(detail).toBeGreaterThan(whole * 0.8);
});

test("the address of 2D plays the market in 2D and asks for no model", async ({ page }) => {
  const flat = drawingsOf(page);
  await openMarket(page, /^Pasar 2-2/, "/?look=2d");
  const sum = await checkPrices(page);
  await typeTotal(page, sum);
  const note = page.getByRole("button", { name: /^Ambil uang/ });
  const due = Number((await note.getAttribute("aria-label"))!.match(/\d+$/)![0]) - sum;
  await note.tap();
  await expect(flatNote(page)).toBeVisible();
  expect(models).toEqual([]);
  expect(flat).toHaveLength(1);
  // The 2D stall of the result has the drawings too.
  await page.clock.runFor(1500);
  await fillTray(page, due);
  await page.getByRole("button", { name: "Oke, beri kembalian", exact: true }).tap();
  await page.clock.runFor(4000);
  await endShift(page);
  await expect(page.locator(".result-nenek")).toBeVisible();
});

test("a phone without WebGL2 sees the market's map, and is told at a stage", async ({ page }) => {
  await withoutWebGL2(page);
  const flat = drawingsOf(page);
  await start(page, "/", market);
  await openFromMap(page, /^Pasar 2-2/);
  await expect(cannot(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  expect(models).toEqual([]);
  expect(flat).toEqual([]);
});

test("a market that does not download shows Nenek's card, and Coba lagi plays in 3D", async ({
  page,
}) => {
  const file = /\/market-[\w-]+\.glb$/;
  await page.route(file, (route) => route.abort());
  await start(page, "/", market);
  await openFromMap(page, /^Pasar 2-2/);
  await expect(offline(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  await page.unroute(file);
  await again(page);
  await expect(page.locator(".shift-solid")).toBeVisible();
  await takeNote(page);
  await expect(flatNote(page)).toHaveCount(0);
  await expect(page.locator(".change-on-tray")).toBeVisible();
});

test("a market that is late is waited for with a note, and then the shift is 3D", async ({
  page,
}) => {
  const late = Promise.withResolvers<void>();
  await page.route(/\/market-[\w-]+\.glb$/, async (route) => {
    await late.promise;
    await route.continue();
  });
  await start(page, "/", market);
  await openFromMap(page, /^Pasar 2-2/);
  await page.clock.runFor(10_000);
  await expect(note(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  late.resolve();
  await expect(page.locator(".shift-solid")).toBeVisible();
  await takeNote(page);
  await expect(flatNote(page)).toHaveCount(0);
  await expect(page.locator(".change-on-tray")).toBeVisible();
  expect(asked()).toEqual(["market", "market-people", "village"]);
});

test("the title stays while the map of World 2 downloads, and no model comes with it", async ({
  page,
}) => {
  const set = /\/assets\/market-[\w-]{8}\.js$/;
  const late = Promise.withResolvers<void>();
  await page.route(set, async (route) => {
    await late.promise;
    await route.continue();
  });
  await start(page, "/", market);
  await page.clock.runFor(2000);
  await expect(note(page)).toBeVisible();
  await expect(village(page)).toBeVisible();
  const [drawn] = await drawings(page);
  expect(drawn!.lost).toBe(false);
  expect(drawn!.size[0]).toBeGreaterThan(1);
  late.resolve();
  await expect(page.getByRole("region", { name: "Dunia 2: Pasar" })).toBeVisible();
  expect(models).toEqual(["village"]);
});

test("a pause holds the change on its way to the hand", async ({ page }) => {
  await openMarket(page);
  await fillTray(page, await takeNote(page));
  const tray = await coinsOnTray(page);
  await page.getByRole("button", { name: "Oke, beri kembalian", exact: true }).tap();
  await page.getByRole("button", { name: "Jeda" }).tap();
  const held = await coinsOnTray(page);
  // The slide takes a third of a second of real time.
  await page.waitForTimeout(600);
  expect(await coinsOnTray(page)).toEqual(held);
  expect(held).toHaveLength(tray.length);
  expect(Number(held[0]!.opacity)).toBeGreaterThan(0);
  await tapWhenReady(page, page.getByRole("button", { name: "Lanjut", exact: true }));
  await expect
    .poll(async () => (await coinsOnTray(page)).map((coin) => coin.opacity))
    .toEqual(tray.map(() => "0"));
});

test("with reduced motion the right change stays on the tray", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openMarket(page);
  await fillTray(page, await takeNote(page));
  const tray = await coinsOnTray(page);
  await page.getByRole("button", { name: "Oke, beri kembalian", exact: true }).tap();
  await expect(page.locator(".change-tray-right")).toBeVisible();
  expect(await coinsOnTray(page)).toEqual(tray);
});

// Every stage before World 5 but 4-4, so that no stage played here has a guide, and Main leads to the
// minimarket: with 4-4 passed it would lead to the hypermarket, which `?look=2d` draws in 3D.
const EVERY = Object.fromEntries(
  ["1", "2", "3", "4"]
    .flatMap((world) => [1, 2, 3, 4].map((at) => [`${world}-${at}`, passed] as const))
    .filter(([stage]) => stage !== "4-4"),
);
const solidShift = (page: Page) => page.locator(".shift-solid");
const back = (page: Page, world: number) =>
  tapWhenReady(page, page.getByRole("button", { name: `Kembali ke Dunia ${world}`, exact: true }));

// The last two worlds, where every order has pictures of its own on the page.
const LATER = [
  {
    world: "bakery",
    stage: /^Toko Roti 3-1/,
    serve: serveBread,
    models: ["bakery", "bakery-people", "market-people", "village"],
  },
  {
    world: "minimarket",
    stage: /^Minimarket 4-1/,
    serve: serveBasket,
    models: ["bakery-people", "market-people", "minimarket", "minimarket-people", "village"],
  },
] as const;

for (const { world, stage, serve, models: own } of LATER) {
  const toStage = async (page: Page, address = "/") => {
    await start(page, address, EVERY);
    if (world === "bakery") {
      await back(page, 3);
    }
    await openFromMap(page, stage);
  };
  const open = async (page: Page, address = "/") => {
    await toStage(page, address);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  };
  // What only 2D draws of this world.
  const flatFiles = (page: Page) => {
    const files: Array<string> = [];
    page.on("request", (request) => {
      if (request.url().includes(`/${world}-drawings-`)) {
        files.push(request.url());
      }
    });
    return files;
  };

  test(`the ${world} is played in the village, from the first customer to both results`, async ({
    page,
  }) => {
    // The same customers each run: the seed of a shift is random.
    await page.addInitScript(() => {
      Object.assign(crypto, { getRandomValues: (array: Uint32Array) => array.fill(42) });
    });
    const flat = flatFiles(page);
    await open(page);
    await expect(solidShift(page)).toBeVisible();
    for (let count = 0; count < 2; count++) {
      await serve(page);
    }
    await expect(flatNote(page)).toHaveCount(0);
    await endShift(page);
    await expect(page.getByRole("heading", { name: "Lulus!" })).toBeVisible();
    await expect(village(page)).toBeVisible();
    await expect(page.locator(".result-nenek")).toHaveCount(0);
    await tapWhenReady(page, page.getByRole("button", { name: "Main lagi", exact: true }));
    await expect(solidShift(page)).toBeVisible();
    await endShift(page);
    await expect(page.getByText("Tutup", { exact: true })).toBeVisible();
    await expect(village(page)).toBeVisible();
    expect((await drawings(page)).filter(({ lost }) => !lost)).toHaveLength(1);
    expect(asked()).toEqual(expect.arrayContaining([...own]));
    // Nobody needs the older place.
    expect(asked()).not.toContain("market");
    expect(flat).toEqual([]);
  });

  test(`the address of 2D plays the ${world} without a model or a picture of it`, async ({
    page,
  }) => {
    const pictures: Array<string> = [];
    page.on("request", (request) => {
      if (/\.(webp|glb)$/.test(request.url())) {
        pictures.push(request.url());
      }
    });
    await open(page, "/?look=2d");
    await serve(page);
    await expect(solidShift(page)).toHaveCount(0);
    await endShift(page);
    await expect(page.locator(".result-nenek")).toBeVisible();
    expect(pictures).toEqual([]);
  });

  for (const file of [world, `${world}-people`]) {
    test(`without ${file}.glb the ${world} shows Nenek's card, and Coba lagi plays it`, async ({
      page,
    }) => {
      const blocked = new RegExp(`/${file}-[\\w-]{8}\\.glb$`);
      await page.route(blocked, (route) => route.abort());
      await toStage(page);
      await expect(offline(page)).toBeVisible();
      await expect(page.locator(".shift")).toHaveCount(0);
      await page.unroute(blocked);
      await again(page);
      await expect(solidShift(page)).toBeVisible();
      await serve(page);
      await expect(flatNote(page)).toHaveCount(0);
      await endShift(page);
      await expect(village(page)).toBeVisible();
    });
  }
}

test("both queues of 4-3 are served in the village, and one who gives up says sorry", async ({
  page,
}) => {
  await start(page, "/", EVERY);
  await openFromMap(page, /^Minimarket 4-3/);
  await expect(solidShift(page)).toBeVisible();
  const pick = async (side: string) => {
    const button = page.getByRole("button", { name: new RegExp(`^Layani antrean ${side}`) });
    // Until they have walked to the front.
    await page.clock.runFor(3000);
    await tapWhenReady(page, button);
    await page.clock.runFor(1500);
  };
  for (const side of ["kanan", "kiri"]) {
    await pick(side);
    await serveBasket(page);
  }
  await expect(page.getByLabel(/^2 dari \d+ pelanggan terlayani$/)).toBeVisible();
  // Nobody is served any more, and only the left queue is picked, so the right one gives up in time.
  const left = page.getByRole("button", { name: /^Layani antrean kiri/ });
  const sorry = page.locator(".lm-note", { hasText: "Maaf" });
  await expect(async () => {
    if (await left.isVisible()) {
      await left.tap({ timeout: 1000 });
    }
    await page.clock.runFor(500);
    await expect(sorry).toBeVisible({ timeout: 50 });
  }).toPass({ timeout: 60_000, intervals: [0] });
});

test("a way through all four worlds and back keeps one drawing", async ({ page }) => {
  const visit = async (stage: RegExp) => {
    await openFromMap(page, stage);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
    expect((await drawings(page)).filter(({ lost }) => !lost)).toHaveLength(1);
    await expect(solidShift(page)).toBeVisible();
    await mapFromPause(page);
  };
  const onwards = (name: string) =>
    tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  await start(page, "/", EVERY);
  await visit(/^Minimarket 4-2/);
  for (let again = 0; again < 2; again++) {
    await back(page, 3);
    await visit(/^Toko Roti 3-2/);
    await back(page, 2);
    await visit(/^Pasar 2-2/);
    await back(page, 1);
    await visit(/^Warung 1-2/);
    await onwards("Buka Pasar");
    await visit(/^Pasar 2-2/);
    await onwards("Buka Toko Roti");
    await visit(/^Toko Roti 3-2/);
    await onwards("Buka Minimarket");
    await visit(/^Minimarket 4-2/);
  }
  // Each world with its own sharp floor, over the one inside its model.
  const names = ["bakery-ground", "market-ground", "minimarket-ground", "village-ground"];
  await expect.poll(() => [...new Set(sharp)].toSorted()).toEqual(names);
  expect((await floors(page)).slice(-2)).toEqual([1536, 3072]);
});

// The browser takes the graphics of the newest drawing, as a phone short of memory does.
async function loseGraphics(page: Page) {
  await page.evaluate(() => {
    const extension = globalThis.drawings.at(-1)!.getExtension("WEBGL_lose_context")!;
    Object.assign(globalThis, { bringBack: () => extension.restoreContext() });
    extension.loseContext();
  });
}
const bringBack = (page: Page) => page.evaluate("bringBack()");
const still = (page: Page) => page.locator(".shift-still");
const countdown = (page: Page) => page.locator(".shift-countdown");
const clockOf = (page: Page) => page.getByLabel(/^Sisa waktu /).getAttribute("aria-label");
// The clock of the shift does not move for some seconds.
async function stands(page: Page) {
  await expect(still(page)).toBeVisible();
  const before = await clockOf(page);
  await page.clock.runFor(3000);
  expect(await clockOf(page)).toBe(before);
}
// 3, 2, 1, and then the clock moves.
async function goesOn(page: Page) {
  await expect(countdown(page)).toBeVisible();
  const before = await clockOf(page);
  await page.clock.runFor(3000);
  await expect(still(page)).toHaveCount(0);
  await page.clock.runFor(2000);
  expect(await clockOf(page)).not.toBe(before);
}
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((hidden) => {
    if (hidden) {
      Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    } else {
      delete (document as { visibilityState?: string }).visibilityState;
    }
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

test("a shift stands while the phone has dropped the graphics, and goes on by itself", async ({
  page,
}) => {
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  await loseGraphics(page);
  await stands(page);
  // A hidden page does not count towards giving up.
  await setHidden(page, true);
  await page.clock.runFor(8000);
  await setHidden(page, false);
  await stands(page);
  await bringBack(page);
  await goesOn(page);

  // A pause card stays, however long it takes, and Lanjut waits for the graphics.
  await page.getByRole("button", { name: "Jeda" }).tap();
  await loseGraphics(page);
  await page.clock.runFor(8000);
  await tapWhenReady(page, page.getByRole("button", { name: "Lanjut", exact: true }));
  await stands(page);
  await expect(countdown(page)).toHaveCount(0);
  await bringBack(page);
  await goesOn(page);

  // Lost on the map, before the shift opens.
  await mapFromPause(page);
  await loseGraphics(page);
  await openFromMap(page, /^Warung 1-2/);
  await stands(page);
  await bringBack(page);
  await goesOn(page);
});

const pauseCard = (page: Page) => page.getByRole("heading", { name: "Istirahat dulu" });

test("graphics that do not come back close the village, unless they are back first", async ({
  page,
}) => {
  await open(page, /^Warung 1-2/);
  await serveCustomer(page);
  await loseGraphics(page);
  await stands(page);
  await bringBack(page);
  await goesOn(page);

  // A pause card stays, and the wait starts at Lanjut.
  await page.getByRole("button", { name: "Jeda" }).tap();
  await loseGraphics(page);
  await page.clock.runFor(8000);
  await expect(pauseCard(page)).toBeVisible();
  await tapWhenReady(page, page.getByRole("button", { name: "Lanjut", exact: true }));
  await page.clock.runFor(2000);
  await expect(solidShift(page)).toBeVisible();
  await page.clock.runFor(3500);
  await expect(cannot(page)).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);

  // The next tap opens it again.
  await tapWhenReady(page, page.getByRole("button", { name: "Oke", exact: true }));
  await openFromMap(page, /^Warung 1-2/);
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
});

test("while a shift waits for its graphics, the pause button leads out", async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 });
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  await loseGraphics(page);
  await page.clock.runFor(2000);
  await mapFromPause(page);
  await page.clock.runFor(6000);
  await expect(page.getByRole("button", { name: /^Warung 1-2/ })).toBeVisible();
  await expect(page.locator(".shift")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("a shift in 2D says that the graphics are gone, until they are back", async ({ page }) => {
  await open(page, /^Warung 1-2/, "/?look=2d");
  await expect(served(page, 0)).toBeVisible();
  await loseGraphics(page);
  await stands(page);
  await page.clock.runFor(2500);
  await expect(page.getByRole("alert")).toContainText("Gambarnya belum bisa muncul di sini.");
  await bringBack(page);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await goesOn(page);
});

test("graphics that do not come back close the hypermarket, and the next tap opens it", async ({
  page,
}) => {
  // With 5-1 passed, Main leads to its map and no scene comes first.
  await start(page, "/", { ...EVERY, "4-4": passed, "5-1": passed });
  await openFromMap(page, /^Hypermarket 5-1/);
  await expect(solidShift(page)).toBeVisible();
  await loseGraphics(page);
  await expect(still(page)).toBeVisible();
  await page.clock.runFor(5500);
  await expect(cannot(page)).toBeVisible();
  await tapWhenReady(page, page.getByRole("button", { name: "Oke", exact: true }));
  await openFromMap(page, /^Hypermarket 5-1/);
  await expect(solidShift(page)).toBeVisible();
  expect((await drawings(page)).at(-1)).toMatchObject({ lost: false });
  const before = await clockOf(page);
  await page.clock.runFor(3000);
  expect(await clockOf(page)).not.toBe(before);
});

// The draw calls of the next `ms`.
async function drawnIn(page: Page, ms: number) {
  const calls = () => page.evaluate(() => globalThis.calls);
  const before = await calls();
  await page.clock.runFor(ms);
  return (await calls()) - before;
}

const pauseShift = async (page: Page) => {
  await tapWhenReady(page, page.getByRole("button", { name: "Jeda" }));
  await expect(pauseCard(page)).toBeVisible();
  await page.clock.runFor(500);
};
const turnUpright = async (page: Page) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("dialog", { name: "Putar HP-mu untuk main" })).toBeVisible();
  await page.clock.runFor(500);
};
const turnBack = (page: Page) => page.setViewportSize({ width: 844, height: 390 });

test("a shift that stands draws nothing, under a card, a countdown or a turned phone", async ({
  page,
}) => {
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  expect(await drawnIn(page, 1000)).toBeGreaterThan(0);
  await pauseShift(page);
  expect(await drawnIn(page, 3000)).toBe(0);
  await turnUpright(page);
  expect(await drawnIn(page, 3000)).toBe(0);
  await turnBack(page);
  await tapWhenReady(page, page.getByRole("button", { name: "Lanjut", exact: true }));
  await expect(page.locator(".shift-count")).toBeVisible();
  expect(await drawnIn(page, 1000)).toBe(0);
  await page.clock.runFor(2000);
  expect(await drawnIn(page, 1000)).toBeGreaterThan(0);
  // Turned while it runs, with no card.
  await turnUpright(page);
  expect(await drawnIn(page, 3000)).toBe(0);
});

test("the title behind the turn-phone screen draws nothing", async ({ page }) => {
  await page.goto("/");
  await expect(village(page)).toBeVisible();
  expect(await drawnIn(page, 1000)).toBeGreaterThan(0);
  await turnUpright(page);
  expect(await drawnIn(page, 3000)).toBe(0);
  await turnBack(page);
  expect(await drawnIn(page, 1000)).toBeGreaterThan(0);
});

test("under a pause card the shop is there after a new size and after lost graphics", async ({
  page,
  browserName,
}) => {
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  await pauseShift(page);
  // Left of the card, where the shop is seen. An empty picture makes a small file.
  const detail = async () =>
    (await page.screenshot({ clip: { x: 0, y: 60, width: 100, height: 300 } })).length;
  const first = await detail();
  // A larger phone, where the card still leaves the shop to be seen.
  await page.setViewportSize({ width: 932, height: 430 });
  await expect.poll(detail).toBeGreaterThan(first * 0.8);
  // As many pixels as its new box takes.
  const fits = (it: HTMLCanvasElement) =>
    it.width === Math.round(it.clientWidth * Math.max(devicePixelRatio, 2));
  await expect.poll(() => page.locator(".shift canvas").evaluate(fits)).toBe(true);
  await page.clock.runFor(500);
  const whole = await detail();

  await loseGraphics(page);
  await expect.poll(async () => (await drawings(page)).at(-1)).toMatchObject({ lost: true });
  // Safari keeps the last picture.
  if (browserName === "chromium") {
    await expect.poll(detail).toBeLessThan(whole / 2);
  }
  const before = await page.evaluate(() => globalThis.calls);
  await bringBack(page);
  await expect.poll(() => page.evaluate(() => globalThis.calls)).toBeGreaterThan(before);
  await expect.poll(detail).toBeGreaterThan(whole * 0.8);
  expect(await drawnIn(page, 3000)).toBe(0);
  await expect(pauseCard(page)).toBeVisible();
});

test("a sharp floor that comes under a pause card is painted", async ({ page }) => {
  const late = Promise.withResolvers<void>();
  await page.route("**/village-ground*.webp", async (route) => {
    await late.promise;
    await route.continue();
  });
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  await pauseShift(page);
  expect(await drawnIn(page, 1000)).toBe(0);
  const before = await page.evaluate(() => globalThis.calls);
  late.resolve();
  await expect.poll(() => floors(page)).toEqual([1536, 3072]);
  expect(await page.evaluate(() => globalThis.calls)).toBeGreaterThan(before);
  expect(await drawnIn(page, 1000)).toBe(0);
});

// How many pixels of the shift's canvas make one point of it.
const sharpness = (page: Page) =>
  page.locator(".shift canvas").evaluate((it: HTMLCanvasElement) => it.width / it.clientWidth);

test.describe("on a screen of 2 pixels for each point", () => {
  test.use({ deviceScaleFactor: 2 });

  test("a slow phone goes light in the same shift of 1-2, and starts light in the next", async ({
    page,
  }) => {
    await open(page, /^Warung 1-2/);
    await serveCustomer(page);
    expect(await sharpness(page)).toBe(2);
    // A frame only every 50 ms, which is 20 a second.
    await expect(async () => {
      await page.clock.fastForward(50);
      expect(await sharpness(page)).toBe(1);
    }).toPass({ intervals: [0] });
    await expect(served(page, 1)).toBeVisible();
    await serveCustomer(page);
    await expect(served(page, 2)).toBeVisible();

    await mapFromPause(page);
    await openFromMap(page, /^Warung 1-2/);
    await expect(served(page, 0)).toBeVisible();
    expect(await sharpness(page)).toBe(1);
    expect(models).toEqual(["village"]);
  });
});

test.describe("on a screen of 3 pixels for each point", () => {
  test.use({ deviceScaleFactor: 3 });

  test("2-4 is a shop in 3D on a chip that holds 4096 pixels", async ({ page }) => {
    await page.addInitScript(() => {
      const webgl = WebGL2RenderingContext.prototype;
      const { getParameter } = webgl;
      webgl.getParameter = function (name) {
        return name === this.MAX_TEXTURE_SIZE ? 4096 : (getParameter.call(this, name) as unknown);
      };
    });
    await openMarket(page, /^Pasar 2-4/, "/", { "2-2": passed, "2-3": passed });
    await serveMarket(page);
    await expect(page.locator(".shift-solid")).toBeVisible();
    expect((await drawings(page)).at(-1)).toMatchObject({ lost: false });
    await mapFromPause(page);
  });
});
