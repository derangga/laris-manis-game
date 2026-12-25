import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { checkPrices, endShift, newPlayer, serveCustomer, tapWhenReady, typeTotal } from "./play";

// The service worker would answer for the network, which these tests watch.
test.use({ serviceWorkers: "block" });

declare global {
  // Every WebGL drawing that the page made, in order.
  var drawings: Array<WebGL2RenderingContext>;
}

let errors: Array<string>;
let models: Array<string>;

test.beforeEach(async ({ page }) => {
  // Without a graphics card the processor draws every frame of the fake clock.
  test.slow();
  errors = [];
  models = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    // The browser's own line for a request that a test fails on purpose.
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) {
      errors.push(message.text());
    }
  });
  page.on("request", (request) => {
    const [model] = request.url().match(/[a-z]+(?=-[\w-]+\.glb$)/) ?? [];
    if (model) {
      models.push(model);
    }
  });
  await page.addInitScript(() => {
    globalThis.drawings = [];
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
// Stages 1-1 to 1-3 are passed, and `more`. Goes to the map.
async function start(page: Page, address: string, more = {}) {
  const save = JSON.stringify({
    version: 1,
    player: "tala",
    progress: { "1-1": passed, "1-2": passed, "1-3": passed, ...more },
    failsInARow: {},
    settings: { timer: true, sound: false, music: false },
    profileId: null,
  });
  await page.addInitScript((value) => localStorage.setItem("larismanis.save", value), save);
  await page.goto(address);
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

test("stage 1-2 is played in the village, from the first customer to the result", async ({
  page,
}) => {
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  expect(models).toEqual(["village"]);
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
  const ratio = await page.evaluate(() => devicePixelRatio);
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

test("a stage of World 2 gives the memory of the village back, and World 1 is 3D again after", async ({
  page,
}) => {
  const tap = (name: string) => tapWhenReady(page, page.getByRole("button", { name, exact: true }));
  const play = async (stage: RegExp) => {
    await openFromMap(page, stage);
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
  };
  // Main leads to the market.
  await start(page, "/", { "1-4": passed, "2-1": passed });
  await tap("Kembali ke Dunia 1");
  await play(/^Warung 1-2/);
  await tap("Jeda");
  await tap("Peta");
  await tap("Buka Pasar");
  await play(/^Pasar 2-1/);
  expect((await drawings(page))[0]).toMatchObject({ lost: true });
  await tap("Jeda");
  await tap("Peta");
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

test("a phone without WebGL2 keeps the picture, asks for no model and plays in 2D", async ({
  page,
}) => {
  await page.addInitScript(() => Reflect.deleteProperty(window, "WebGL2RenderingContext"));
  await page.goto("/");
  await expect(page.locator(".title-picture")).toBeVisible();
  await open(page, /^Warung 1-2/);
  await expect(served(page, 0)).toBeVisible();
  await expect(handInPage(page)).toHaveCount(0);
  expect(models).toEqual([]);
});

test("Nenek guides a new player through the first customer in the village", async ({ page }) => {
  await page.goto("/");
  await newPlayer(page, () =>
    tapWhenReady(page, page.getByRole("button", { name: "Lewati", exact: true })),
  );
  const hand = handInPage(page);
  const items = page.getByRole("button", { name: /^Lihat harga / });
  await expect(page.locator(".shift-guide")).toContainText("Ketuk barangnya.");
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
  await expect(page.locator(".shift-guide")).toContainText("Sekarang yang ini.");
  await pointsAt(second);

  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  await expect(hand).toHaveCount(0);
  await serveCustomer(page, { slip: true });
  await expect(served(page, 2)).toBeVisible();
  expect(models).toEqual(["village"]);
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
});

test("a village that does not download gives a shift in 2D", async ({ page }) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".title-picture")).toBeVisible();
  await open(page, /^Warung 1-2/);
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  await expect(handInPage(page)).toHaveCount(0);
  await endShift(page);
  await expect(page.locator(".result-nenek")).toBeVisible();
  await expect(village(page)).toHaveCount(0);
  expect(models).toContain("village");
});

test("a village that is late gives a shift in 2D, and the next one is 3D without a new download", async ({
  page,
}) => {
  const late = Promise.withResolvers<void>();
  await page.route("**/*.glb", async (route) => {
    await late.promise;
    await route.continue();
  });
  await open(page, /^Warung 1-2/);
  await page.clock.runFor(4100);
  await serveCustomer(page);
  await expect(served(page, 1)).toBeVisible();
  await expect(handInPage(page)).toHaveCount(0);

  const model = page.waitForResponse("**/*.glb");
  late.resolve();
  await (await model).finished();
  await tapWhenReady(page, page.getByRole("button", { name: "Jeda" }));
  await tapWhenReady(page, page.getByRole("button", { name: "Peta", exact: true }));
  await openFromMap(page, /^Warung 1-2/);
  const total = await checkPrices(page);
  await typeTotal(page, total);
  await expect(page.getByRole("button", { name: "Ambil uang" })).toBeVisible();
  await expect(handInPage(page)).toBeVisible();
  expect(models).toEqual(["village"]);
});
