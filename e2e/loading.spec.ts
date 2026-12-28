// The loading screen of the start, which index.html shows before any JavaScript of the game.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { createServer, request as ask } from "node:http";
import type { AddressInfo } from "node:net";
import { tapWhenReady } from "./play";

// The service worker would answer for the network, which these tests watch.
test.use({ serviceWorkers: "block" });

declare global {
  // What the loading screen has shown in this tab.
  var seen: { card: boolean; bar: Array<number>; fades: number };
}

const LINE = "Sebentar, warungnya disiapkan dulu.";
const BROKEN = "Belum bisa dibuka. Cek internetnya, ya.";
const MODEL = /\/village-[\w-]{8}\.glb$/;
const PORTRAIT = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };

let errors: Array<string>;
let models: Array<string>;

test.beforeEach(({ page }) => {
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
    if (request.url().endsWith(".glb")) {
      models.push(request.url());
    }
  });
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const loading = (page: Page) => page.locator("#loading");
const card = (page: Page) => page.locator(".loading-card");
const progress = (page: Page) => page.getByRole("progressbar", { name: LINE });
const bar = async (page: Page) => Number(await progress(page).getAttribute("aria-valuenow"));
const village = (page: Page) => page.locator(".village canvas");
const title = (page: Page) => page.locator("section.title");
const main = (page: Page) => page.getByRole("button", { name: "Main", exact: true });
const turnScreen = (page: Page) => page.getByRole("dialog", { name: "Putar HP-mu untuk main" });

// The card comes and stays by CSS, which the fake clock does not move.
async function covered(page: Page) {
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toHaveCSS("opacity", "1");
}

// The timers of the page move only when a test says so, so a slow runner does not reach 8 s.
async function stopClock(page: Page) {
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
}

// Moves the stopped clock on until the check passes.
async function until(page: Page, check: () => Promise<void>) {
  let waited = 0;
  await expect(async () => {
    await page.clock.runFor(50);
    waited += 50;
    await check();
  }).toPass({ intervals: [50], timeout: 30_000 });
  return waited;
}

async function gone(page: Page) {
  const waited = await until(page, () => expect(loading(page)).toHaveCount(0, { timeout: 50 }));
  // Not the doing of the 8 seconds.
  expect(waited).toBeLessThan(6000);
}

// Holds the model back until what it gives back is called.
async function held(page: Page, pattern: RegExp = MODEL) {
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.route(pattern, async (route) => {
    await promise;
    await route.continue();
  });
  return resolve;
}

async function watch(page: Page) {
  await page.addInitScript(() => {
    globalThis.seen = { card: false, bar: [], fades: 0 };
    // Every frame, as a poll from the test would miss a short visit.
    const look = () => {
      const card = document.querySelector(".loading-card");
      if (card) {
        const style = getComputedStyle(card);
        globalThis.seen.card ||= style.visibility !== "hidden" && Number(style.opacity) > 0;
      }
      requestAnimationFrame(look);
    };
    look();
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        globalThis.seen.bar.push(Number((target as Element).getAttribute("aria-valuenow")));
      }
    }).observe(document, { subtree: true, attributeFilter: ["aria-valuenow"] });
    const fades = (target: EventTarget | null) => {
      if ((target as Element).id === "loading") {
        globalThis.seen.fades++;
      }
    };
    document.addEventListener("transitionrun", (event) => {
      if (event.propertyName === "opacity") {
        fades(event.target);
      }
    });
    document.addEventListener("animationstart", (event) => {
      const frames = (event.target as Element)
        .getAnimations()
        .flatMap((one) => (one.effect as KeyframeEffect).getKeyframes());
      if (frames.some((frame) => "opacity" in frame)) {
        fades(event.target);
      }
    });
    const { animate } = Element.prototype;
    Element.prototype.animate = function (...asked) {
      fades(this);
      return animate.apply(this, asked);
    };
  });
}

// The preview server behind a server of our own, which sees what leaves the browser and can send the
// model in pieces, as a page.route cannot.
async function between(baseURL: string, inPieces = false) {
  // The status of each answer for the model: 200 has the file in it, 304 does not.
  const answers: Array<number> = [];
  let send: ((upTo: number) => void) | undefined;
  const server = createServer((request, response) => {
    const headers = { ...request.headers };
    const model = MODEL.test(request.url!);
    if (model && inPieces) {
      delete headers["accept-encoding"];
    }
    const from = ask(new URL(request.url!, baseURL), { headers }, (answer) => {
      if (model) {
        answers.push(answer.statusCode!);
      }
      if (!model || !inPieces) {
        response.writeHead(answer.statusCode!, answer.headers);
        answer.pipe(response);
        return;
      }
      const parts: Array<Buffer> = [];
      answer.on("data", (part: Buffer) => parts.push(part));
      answer.on("end", () => {
        const file = Buffer.concat(parts);
        const { "content-length": _, ...rest } = answer.headers;
        response.writeHead(answer.statusCode!, rest);
        response.flushHeaders();
        let at = 0;
        send = (upTo) => {
          const end = Math.floor(file.length * upTo);
          response.write(file.subarray(at, end));
          at = end;
          if (upTo === 1) {
            response.end();
          }
        };
      });
    });
    from.end();
  });
  await new Promise<void>((resolve) => {
    server.listen(0, "localhost", resolve);
  });
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/`,
    answers,
    send: () => send,
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}

test("a slow model: the bar rises with it, and then the title is there in 3D", async ({
  page,
  baseURL,
}) => {
  const server = await between(baseURL!, true);
  await watch(page);
  await stopClock(page);
  await page.goto(server.url);
  await covered(page);
  await expect(card(page)).toContainText("Laris Manis");
  await expect(card(page)).toContainText(LINE);
  await expect(page.locator("#root")).toHaveAttribute("inert", "");
  // A tap where Main is lands on the loading screen.
  const play = page.locator(".title-play button");
  await expect(play).toBeAttached();
  expect(
    await play.evaluate((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return !!document.elementFromPoint(x + width / 2, y + height / 2)?.closest("#loading");
    }),
  ).toBe(true);

  await until(page, async () => expect(server.send()).toBeDefined());
  // The small files first, so that only the model moves the bar from here on.
  await page.evaluate(() => document.fonts.ready.then(() => {}));
  await expect
    .poll(() =>
      page.locator(".title-picture").evaluate((image: HTMLImageElement) => image.complete),
    )
    .toBe(true);
  await page.clock.runFor(500);
  let last = await bar(page);
  // Between two steps it stands still.
  await page.waitForTimeout(500);
  await page.clock.runFor(500);
  expect(await bar(page)).toBe(last);
  for (const part of [0.25, 0.5, 0.999]) {
    server.send()!(part);
    await until(page, async () => expect(await bar(page)).toBeGreaterThan(last));
    last = await bar(page);
    expect(last).toBeLessThan(100);
  }
  await expect(loading(page)).toHaveCount(1);

  server.send()!(1);
  await gone(page);
  await expect(village(page)).toBeVisible();
  expect(
    await village(page).evaluate((canvas) => {
      let opacity = 1;
      for (let at: Element | null = canvas; at; at = at.parentElement) {
        opacity *= Number(getComputedStyle(at).opacity);
      }
      return opacity;
    }),
  ).toBe(1);
  await expect(title(page)).toBeFocused();
  const seen = await page.evaluate(() => globalThis.seen);
  expect(seen.bar).toEqual(seen.bar.toSorted((a, b) => a - b));
  // It fades out, which also shows that the test of reduced motion would see a fade.
  expect(seen.fades).toBeGreaterThan(0);
  server.close();
});

test("a model that never comes: the picture after 8 seconds, and 3D when it is in", async ({
  page,
}) => {
  const send = await held(page);
  await stopClock(page);
  await page.goto("/");
  await covered(page);
  await page.clock.runFor(6000);
  await expect(loading(page)).toHaveCount(1);
  await covered(page);
  expect(await bar(page)).toBeLessThan(100);

  await page.clock.fastForward(2500);
  await gone(page);
  await expect(page.locator(".title-picture")).toBeVisible();
  await expect(village(page)).toHaveCount(0);
  await expect(title(page)).toBeFocused();

  send();
  await until(page, () => expect(village(page)).toBeVisible({ timeout: 50 }));
  await expect(page.locator(".title-fade")).toHaveCount(1);
  await tapWhenReady(page, main(page));
  await expect(page.getByRole("button", { name: "Lewati", exact: true })).toBeVisible();
});

test("a model that fails: the title with the picture at once", async ({ page }) => {
  await page.route(MODEL, (route) => route.abort());
  await stopClock(page);
  await page.goto("/");
  await gone(page);
  await expect(page.locator(".title-picture")).toBeVisible();
  await expect(main(page)).toBeVisible();
  await expect(village(page)).toHaveCount(0);
});

test("JavaScript that fails: it says so, and Coba lagi loads the page again", async ({ page }) => {
  await page.route("**/assets/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(card(page)).toContainText(BROKEN);
  const again = page.getByRole("button", { name: "Coba lagi", exact: true });
  await expect(again).toBeVisible();

  await page.unroute("**/assets/*.js");
  await again.tap();
  await expect(loading(page)).toHaveCount(0);
  await expect(main(page)).toBeVisible();
});

for (const [name, address, picture] of [
  ["a phone without WebGL2", "/", ".title-picture"],
  ["2D", "/?look=2d", ".title-nenek"],
] as const) {
  test(`${name} gets the title and asks for no model`, async ({ page }) => {
    if (address === "/") {
      await page.addInitScript(() => Reflect.deleteProperty(window, "WebGL2RenderingContext"));
    }
    await stopClock(page);
    await page.goto(address);
    await gone(page);
    await expect(page.locator(picture)).toBeVisible();
    await expect(main(page)).toBeVisible();
    // What waits for the title is asked for by now.
    await page.clock.runFor(2000);
    await page.waitForTimeout(500);
    await expect(village(page)).toHaveCount(0);
    expect(models).toEqual([]);
  });
}

test("with reduced motion the bar jumps and nothing fades", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const send = await held(page);
  await watch(page);
  await stopClock(page);
  await page.goto("/");
  await covered(page);
  const transitions = await progress(page).evaluate((element) =>
    [element, ...element.querySelectorAll("*")].flatMap((one) =>
      [null, "::before", "::after"].map(
        (pseudo) => getComputedStyle(one, pseudo).transitionDuration,
      ),
    ),
  );
  expect(transitions.filter((duration) => duration !== "0s")).toEqual([]);

  send();
  await gone(page);
  expect(await page.evaluate(() => globalThis.seen.fades)).toBe(0);
});

test("the turn-phone screen lies over the loading screen, and the title gets the focus", async ({
  page,
}) => {
  await page.setViewportSize(PORTRAIT);
  const send = await held(page);
  await stopClock(page);
  await page.goto("/");
  await expect(turnScreen(page)).toBeVisible();
  await expect(loading(page)).toHaveCount(1);
  expect(
    await page.evaluate(
      () => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest(".turn"),
    ),
  ).toBe(true);

  // Loading ends while the phone is still upright, where the focus cannot go to the title.
  send();
  await gone(page);
  await expect(turnScreen(page)).toBeVisible();
  await page.setViewportSize(LANDSCAPE);
  await until(page, () => expect(turnScreen(page)).toHaveCount(0, { timeout: 50 }));
  await expect(title(page)).toBeFocused();
});

test("the model is asked for once", async ({ page }) => {
  await page.goto("/");
  await expect(village(page)).toBeVisible();
  await expect(loading(page)).toHaveCount(0);
  await page.waitForTimeout(1000);
  expect(models.filter((url) => MODEL.test(url))).toHaveLength(1);
});

test("JavaScript that fails and the card while it loads pass axe", async ({ page }) => {
  const check = async (state: string) => {
    await covered(page);
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations
      .filter(({ impact }) => impact === "serious" || impact === "critical")
      .map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`);
    expect.soft(bad, state).toEqual([]);
  };
  await page.route("**/assets/*.js", (route) => route.abort());
  await page.goto("/");
  await expect(card(page)).toContainText(BROKEN);
  await check("failed");

  await page.unroute("**/assets/*.js");
  const send = await held(page);
  // Not waited for: "load" may wait for the held model.
  await page.goto("/", { waitUntil: "commit" });
  await expect(card(page)).toContainText(LINE);
  await check("loading");
  send();
});

test.describe("with the service worker", () => {
  test.use({ serviceWorkers: "allow" });

  const keptModel = (page: Page) =>
    page.evaluate(async () => {
      const names = await caches.keys();
      const all = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
      return all.flat().some(({ url }) => /\/village-[\w-]{8}\.glb$/.test(url));
    });

  test("the model is downloaded once on the first visit", async ({
    page,
    browserName,
    baseURL,
  }) => {
    test.skip(browserName === "webkit", "Playwright's WebKit has no service worker here.");
    const server = await between(baseURL!);
    await page.goto(server.url);
    await expect(village(page)).toBeVisible();
    // The game asks once more for the worker to keep it.
    await expect.poll(() => keptModel(page)).toBe(true);
    // That may reach the server, which with the headers of `vite preview` answers 304, without the
    // file. Cloudflare sends other headers. So only the answers with the file count.
    expect(server.answers.filter((status) => status === 200)).toHaveLength(1);
    server.close();
  });

  test("a second visit never shows the card", async ({ page, browserName }) => {
    await watch(page);
    await page.goto("/");
    await expect(village(page)).toBeVisible();
    if (browserName === "chromium") {
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
      await expect.poll(() => keptModel(page)).toBe(true);
    }
    await page.reload();
    await expect(village(page)).toBeVisible();
    await expect(loading(page)).toHaveCount(0);
    expect(await page.evaluate(() => globalThis.seen.card)).toBe(false);
  });
});
