// Sign-in from the title and the settings, and the consent text after it, against the Worker with its
// sign-in for tests. No test goes to Google: /auth/google/start is answered here.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { deploy } from "./deploy";
import { endShift, newPlayer, serveCustomer, tapWhenReady } from "./play";

const SAVE = JSON.stringify({
  version: 1,
  player: "tala",
  progress: { "1-1": { stars: 3, gold: false } },
  failsInARow: {},
  settings: { timer: true, sound: false, music: false },
  profileId: null,
});
// The same save, joined to a profile of the account.
const JOINED = SAVE.replace('"profileId":null', '"profileId":"p1"');

const newName = () => `tester-${crypto.randomUUID().slice(0, 8)}`;
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string) => tapWhenReady(page, button(page, name));
const card = (page: Page) => page.getByRole("dialog", { name: "Untuk orang tua" });
// Closes the settings too, where it came from them.
const closeCard = (page: Page) =>
  tapWhenReady(page, card(page).getByRole("button", { name: "Tutup" }));
const says = (page: Page, text: string) => page.getByRole("dialog").getByText(text);

const ABOUT = "Masuk supaya bintang anak tersimpan";
const SIGNED_IN = "Anda sudah masuk sebagai:";
const NOT_IN = "Anda belum masuk. Bintang di HP ini tetap aman.";
const ENDED = "Anda perlu masuk lagi. Bintang di HP ini tetap aman.";
const OFFLINE = "Internetnya putus. Main sendiri tetap bisa.";
const NOT_OUT = "Anda belum keluar. Keluar perlu internet";
const STUCK = "Ada yang macet. Coba lagi nanti, ya.";

const stored = (page: Page) =>
  page.evaluate(() => ({
    save: localStorage.getItem("larismanis.save"),
    mark: localStorage.getItem("larismanis.account"),
  }));

type Stored = {
  readonly player: string | null;
  readonly profileId: string | null;
  readonly playerToSend?: boolean;
  readonly progress: Readonly<Record<string, { stars: number }>>;
};
const savedOf = async (page: Page) => {
  const none = '{"player":null,"profileId":null,"progress":{}}';
  const save: Stored = JSON.parse((await stored(page)).save ?? none);
  return save;
};
// The save as signing out leaves it, with the switches of SAVE.
const CLEARED = {
  version: 1,
  player: null,
  progress: {},
  failsInARow: {},
  settings: { timer: true, sound: false, music: false },
  profileId: null,
  clears: 1,
};
// Joined, and the answer is in: the join is written before the stars are sent. SAVE and NEW_CHILD have
// a child that a new account does not have, so that choice waits until then.
const joined = (page: Page) =>
  expect
    .poll(async () => {
      const { profileId, playerToSend } = await savedOf(page);
      return profileId !== null && !playerToSend;
    })
    .toBe(true);
// A card pops in by the real clock, which page.clock does not move, and axe would read it half faded.
const faded = (page: Page) =>
  page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((one) => one.effect?.getTiming().iterations !== Infinity)
        .map((one) => one.finished),
    ),
  );

// The stars in the account of the parent who is signed in here, by stage.
const inAccount = async (page: Page): Promise<Array<string>> => {
  const me: { profile: { results: Array<{ stageId: string }> } } = await (
    await page.request.get("/api/me")
  ).json();
  return me.profile.results.map(({ stageId }) => stageId);
};

const D1 = ".alchemy/e2e/local/d1/cloudflare-runtime-D1DatabaseObject";
// The local database of this run. The game has no way to make a sign-in or a consent old.
function database<Result>(use: (db: DatabaseSync) => Result): Result {
  const file = readdirSync(D1).find(
    (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite",
  );
  const db = new DatabaseSync(`${D1}/${file}`);
  try {
    db.exec("PRAGMA busy_timeout = 5000");
    return use(db);
  } finally {
    db.close();
  }
}
const parentOf = (email: string) =>
  database((db) => String(db.prepare("SELECT id FROM parents WHERE email = ?").get(email)?.["id"]));
// How much is left of a parent, in every table.
const rowsOf = (parent: string) =>
  database((db) => ({
    ...db
      .prepare(
        `SELECT (SELECT COUNT(*) FROM parents WHERE id = :parent) AS parents,
          (SELECT COUNT(*) FROM sessions WHERE parent_id = :parent) AS sessions,
          (SELECT COUNT(*) FROM profiles WHERE parent_id = :parent) AS profiles,
          (SELECT COUNT(*) FROM progress JOIN profiles ON profiles.id = profile_id
            WHERE parent_id = :parent) AS stars`,
      )
      .get({ parent }),
  }));
const GONE = { parents: 0, sessions: 0, profiles: 0, stars: 0 };

// A save with a star, written from a page of the game without the game.
async function seed(page: Page, { mark = false, save = SAVE } = {}) {
  await page.goto("/privasi");
  await page.evaluate(
    ([save, marked]) => {
      localStorage.setItem("larismanis.save", save);
      if (marked) {
        localStorage.setItem("larismanis.account", "1");
      }
    },
    [save, mark ? "1" : ""] as const,
  );
}

// The Worker's sign-in for tests. The cookie lands in the browser's own jar. `agreed`: as a parent who
// accepted the consent text before.
async function devSignIn(page: Page, baseURL: string, name: string, { agreed = true } = {}) {
  const post = (path: string, data: { name: string } | { version: number }) =>
    page.request.post(path, { data, headers: { origin: baseURL } });
  expect((await post("/auth/dev", { name })).status()).toBe(204);
  if (agreed) {
    expect((await post("/api/consent", { version: 1 })).status()).toBe(200);
  }
}

// A round trip to "Google" that signs in and comes back, as the Worker's callback does. A page that
// moves on by itself, because WebKit takes no redirect from a test.
async function standInForGoogle(page: Page, baseURL: string, name: string, { agreed = true } = {}) {
  await page.route("**/auth/google/start", async (route) => {
    await devSignIn(page, baseURL, name, { agreed });
    await route.fulfill({
      contentType: "text/html",
      body: '<meta http-equiv="refresh" content="0;url=/?masuk=ok">',
    });
  });
}

test.describe("signing in", () => {
  // A request that a service worker answers does not reach page.route.
  test.use({ serviceWorkers: "block" });

  let errors: Array<string>;
  test.beforeEach(async ({ page }) => {
    errors = [];
    page.on("pageerror", (error) => errors.push(String(error)));
    await page.route("https://accounts.google.com/**", (route) => route.abort());
    await page.clock.install();
  });
  test.afterEach(() => expect(errors).toEqual([]));

  test("from the title: in, the stars go to the account, and out again", async ({
    page,
    baseURL,
  }) => {
    const name = newName();
    await standInForGoogle(page, baseURL!, name);
    await seed(page);
    await page.goto("/");

    await tap(page, "Masuk");
    await expect(says(page, ABOUT)).toBeVisible();
    // The mark is there before the browser leaves.
    const leaving = page.waitForRequest("**/auth/google/start");
    await tap(page, "Masuk dengan Google");
    await leaving;
    await expect(says(page, SIGNED_IN)).toBeVisible();
    await expect(says(page, `${name}@dev.test`)).toBeVisible();
    await expect(page).toHaveURL("/");
    await joined(page);
    expect(await inAccount(page)).toEqual(["1-1"]);
    expect((await stored(page)).mark).toBe("1");

    await tap(page, "Keluar");
    await expect(button(page, "Masuk dengan Google")).toBeVisible();
    await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
    expect(await savedOf(page)).toEqual(CLEARED);
    expect((await stored(page)).mark).toBeNull();
    await tap(page, "Tutup");
    await expect(button(page, "Masuk")).toBeVisible();

    await page.reload();
    await expect(button(page, "Masuk")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("from the settings: in, and out again", async ({ page, baseURL }) => {
    const name = newName();
    await standInForGoogle(page, baseURL!, name);
    await page.goto("/");

    await tap(page, "Pengaturan");
    await tap(page, "Untuk orang tua");
    await expect(card(page).getByRole("link", { name: "Ketentuan" })).toBeVisible();
    await expect(card(page).getByRole("link", { name: "Privasi" })).toBeVisible();
    await tap(page, "Masuk dengan Google");
    await expect(says(page, SIGNED_IN)).toBeVisible();

    await tap(page, "Tutup");
    // Signed in, the title has no sign-in button, also right after a reload.
    await expect(button(page, "Masuk")).toHaveCount(0);
    await page.reload();
    await expect(button(page, "Main")).toBeVisible();
    await expect(button(page, "Masuk")).toHaveCount(0);

    await tap(page, "Pengaturan");
    await tap(page, "Untuk orang tua");
    await expect(says(page, `${name}@dev.test`)).toBeVisible();
    await tap(page, "Keluar");
    await expect(button(page, "Masuk dengan Google")).toBeVisible();
    expect((await stored(page)).mark).toBeNull();
    const me = await page.request.get("/api/me");
    expect(me.status()).toBe(401);
  });

  test("the card takes the place of the settings: back to them, or out of both", async ({
    page,
  }) => {
    await page.goto("/");
    const settings = page.getByRole("dialog", { name: "Pengaturan" });
    const open = page.locator("dialog[open]");
    const back = button(page, "Kembali ke pengaturan");

    await tap(page, "Pengaturan");
    await expect(settings).toBeVisible();
    await faded(page);
    const size = (await settings.boundingBox())!;
    for (const way of ["arrow", "Escape"]) {
      await tap(page, "Untuk orang tua");
      await expect(card(page)).toBeVisible();
      await expect(open).toHaveCount(1);
      await faded(page);
      expect((await card(page).boundingBox())!.width).toBeCloseTo(size.width, 0);
      await (way === "arrow" ? tapWhenReady(page, back) : page.keyboard.press("Escape"));
      await expect(settings).toBeVisible();
      await expect(open).toHaveCount(1);
      await expect(button(page, "Untuk orang tua")).toBeFocused();
    }

    await tap(page, "Untuk orang tua");
    await closeCard(page);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(button(page, "Pengaturan")).toBeFocused();
    // A new visit to the settings starts at its first button, as ever.
    await tap(page, "Pengaturan");
    await expect(button(page, "Tutup")).toBeFocused();
    await tap(page, "Tutup");

    // From the title there is nothing to go back to.
    await tap(page, "Masuk");
    await expect(says(page, ABOUT)).toBeVisible();
    await expect(back).toHaveCount(0);
    await tap(page, "Tutup");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("an ended session of a joined save: the child plays on, and the parent is told", async ({
    page,
    context,
    baseURL,
  }) => {
    await seed(page, { mark: true, save: JOINED });
    await devSignIn(page, baseURL!, newName());
    await context.clearCookies();
    await page.goto("/");

    await tap(page, "Pengaturan");
    await tap(page, "Untuk orang tua");
    await expect(says(page, ENDED)).toBeVisible();
    await expect(button(page, "Masuk dengan Google")).toBeVisible();
    await closeCard(page);
    // With a profile the mark stays, so the title has no sign-in button.
    await expect(button(page, "Masuk")).toHaveCount(0);
    await tap(page, "Main");
    await expect(page.getByRole("button", { name: /^Warung 1-2, main berikutnya/ })).toBeVisible();
    expect(await stored(page)).toEqual({ save: JOINED, mark: "1" });
  });

  test("an ended session without a profile: sign-in is offered as to a guest", async ({ page }) => {
    await seed(page, { mark: true });
    await page.goto("/");

    // The answer takes the mark away, and then the title offers sign-in again.
    await expect(button(page, "Masuk")).toBeVisible();
    expect(await stored(page)).toEqual({ save: SAVE, mark: null });
    await tap(page, "Masuk");
    await expect(says(page, ABOUT)).toBeVisible();
    await expect(says(page, ENDED)).toHaveCount(0);
  });

  test("without internet: Keluar says so, and the parent stays signed in", async ({
    page,
    context,
    baseURL,
  }) => {
    await seed(page, { mark: true });
    await devSignIn(page, baseURL!, newName());
    await page.goto("/");
    await tap(page, "Pengaturan");
    await tap(page, "Untuk orang tua");
    await expect(says(page, SIGNED_IN)).toBeVisible();
    await joined(page);
    const before = await stored(page);

    await context.setOffline(true);
    await tap(page, "Keluar");
    await expect(says(page, NOT_OUT)).toBeVisible();
    await tap(page, "Oke");
    // Chromium removes it a frame later, and the next wait must not find this one.
    await expect(says(page, NOT_OUT)).toHaveCount(0);
    await expect(says(page, SIGNED_IN)).toBeVisible();
    expect(await stored(page)).toEqual(before);
    // With a keyboard, the focus comes back to the button that asked. WebKit focuses no tapped one.
    await button(page, "Keluar").focus();
    await page.keyboard.press("Enter");
    await expect(says(page, NOT_OUT)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, "Keluar")).toBeFocused();

    await context.setOffline(false);
    await tap(page, "Keluar");
    await expect(button(page, "Masuk dengan Google")).toBeVisible();
    expect(await savedOf(page)).toEqual(CLEARED);
  });

  test("without internet: the card and the sign-in say so, and offer to play", async ({
    page,
    context,
  }) => {
    await seed(page);
    await page.goto("/");
    await tap(page, "Masuk");
    await expect(says(page, ABOUT)).toBeVisible();

    await context.setOffline(true);
    // Not to the browser's own error page.
    await tap(page, "Masuk dengan Google");
    await expect(says(page, OFFLINE)).toBeVisible();
    // The account card goes too, so that the child can play.
    await tap(page, "Main sendiri");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await tap(page, "Masuk");
    await expect(says(page, OFFLINE)).toBeVisible();
    await tap(page, "Main sendiri");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await tap(page, "Masuk");
    await expect(says(page, OFFLINE)).toBeVisible();
    await context.setOffline(false);
    await tap(page, "Coba lagi");
    await expect(says(page, ABOUT)).toBeVisible();
    expect((await stored(page)).save).toBe(SAVE);
  });

  test("the card does not download: says why, and Coba lagi tries again", async ({
    page,
    context,
  }) => {
    let lost = true;
    await page.route("**/assets/AccountCard-*.js", (route) =>
      lost ? route.abort() : route.continue(),
    );
    await page.goto("/");
    await tap(page, "Masuk");
    // The internet is there, so the card does not say that it is gone.
    await expect(says(page, STUCK)).toBeVisible();
    await context.setOffline(true);
    await tap(page, "Coba lagi");
    await expect(says(page, OFFLINE)).toBeVisible();
    await context.setOffline(false);
    lost = false;
    await tap(page, "Coba lagi");
    await expect(says(page, ABOUT)).toBeVisible();
  });

  test("Keluar with the card closed meanwhile: a failure is still said, and the next card follows", async ({
    page,
    baseURL,
  }) => {
    await seed(page, { mark: true });
    await devSignIn(page, baseURL!, newName());
    // Sign-outs wait for the test to answer them.
    const held: Array<(status: number) => void> = [];
    await page.route("**/auth/signout", async (route) => {
      const status = await new Promise<number>((resolve) => {
        held.push(resolve);
      });
      await (status === 204
        ? route.continue()
        : route.fulfill({
            status,
            contentType: "application/json",
            body: '{"_tag":"ServiceUnavailableError"}',
          }));
    });
    const keluarAndClose = async (sent: number) => {
      await tap(page, "Untuk orang tua");
      await expect(says(page, SIGNED_IN)).toBeVisible();
      await tap(page, "Keluar");
      await expect.poll(() => held.length).toBe(sent);
      await tap(page, "Kembali ke pengaturan");
    };
    await page.goto("/");
    await tap(page, "Pengaturan");

    await keluarAndClose(1);
    held[0]!(503);
    await expect(says(page, STUCK)).toBeVisible();
    await tap(page, "Main sendiri");
    expect((await stored(page)).mark).toBe("1");

    await keluarAndClose(2);
    await tap(page, "Untuk orang tua");
    await expect(card(page)).toBeVisible();
    held[1]!(204);
    await expect(button(page, "Masuk dengan Google")).toBeVisible();
    expect(await savedOf(page)).toEqual(CLEARED);
    expect((await stored(page)).mark).toBeNull();
  });

  test("the answer after Google waits out a shift, whatever was tapped", async ({
    page,
    baseURL,
  }) => {
    await seed(page, { mark: true });
    await devSignIn(page, baseURL!, newName());
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/assets/AccountCard-*.js", async (route) => {
      await held;
      await route.continue();
    });
    // WebKit holds the load event back for the script that is held here.
    await page.goto("/?masuk=ok", { waitUntil: "commit" });
    await tap(page, "Main");
    await tapWhenReady(page, page.getByRole("button", { name: /^Warung 1-2, main berikutnya/ }));
    await tap(page, "Mulai");
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();

    const arrived = page.waitForEvent("requestfinished", (request) =>
      request.url().includes("/AccountCard-"),
    );
    release();
    await arrived;
    await page.clock.runFor(2000);
    await expect(card(page)).toHaveCount(0);

    await page.goBack();
    await tap(page, "Peta");
    await expect(says(page, SIGNED_IN)).toBeVisible();
  });

  test("back from Google without signing in: sign-in is offered again", async ({ page }) => {
    // Nothing comes, so the page stays, as one that the back button brings back.
    await page.route("**/auth/google/start", (route) => route.fulfill({ status: 204 }));
    await page.goto("/");
    await tap(page, "Masuk");
    await tap(page, "Masuk dengan Google");
    expect((await stored(page)).mark).toBe("1");

    await page.evaluate(() =>
      dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
    );
    await expect.poll(async () => (await stored(page)).mark).toBeNull();
    await expect(says(page, ABOUT)).toBeVisible();
    await tap(page, "Tutup");
    await expect(button(page, "Masuk")).toBeVisible();
  });

  test("the title follows a sign-in and a sign-out in another tab", async ({ page, context }) => {
    await page.goto("/");
    await expect(button(page, "Masuk")).toBeVisible();
    const other = await context.newPage();
    await other.goto("/privasi");
    await other.evaluate(() => localStorage.setItem("larismanis.account", "1"));
    await expect(button(page, "Masuk")).toHaveCount(0);
    await other.evaluate(() => localStorage.removeItem("larismanis.account"));
    await expect(button(page, "Masuk")).toBeVisible();
  });

  test("a link that says batal shows a signed-in parent who is signed in", async ({
    page,
    baseURL,
  }) => {
    const name = newName();
    await seed(page, { mark: true });
    await devSignIn(page, baseURL!, name);
    await page.goto("/?masuk=batal");
    await expect(says(page, `${name}@dev.test`)).toBeVisible();
    await expect(page.getByText(NOT_IN)).toHaveCount(0);
  });

  test("with the mark, the account is asked only once the title is in", async ({
    page,
    baseURL,
  }) => {
    await seed(page, { mark: true });
    await devSignIn(page, baseURL!, newName());
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/village-*.glb", async (route) => {
      await held;
      await route.continue();
    });
    const asked: Array<string> = [];
    page.on("request", (request) => asked.push(new URL(request.url()).pathname));
    await page.goto("/");
    await expect.poll(() => asked.some((path) => path.endsWith(".glb"))).toBe(true);
    // Real time: the page's clock, which would give up on the model, does not move.
    await page.waitForTimeout(1000);
    expect(asked.filter((path) => /^\/api\/|\/assets\/app-/.test(path))).toEqual([]);
    release();
    await expect.poll(() => asked.includes("/api/me")).toBe(true);
  });

  test("a server problem is never shown as signed out", async ({ page }) => {
    await seed(page, { mark: true });
    await page.route("**/api/me", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: '{"_tag":"ServiceUnavailableError"}',
      }),
    );
    await page.goto("/");
    await expect(button(page, "Main")).toBeVisible();
    await expect(button(page, "Masuk")).toHaveCount(0);
    await tap(page, "Pengaturan");
    await tap(page, "Untuk orang tua");
    await expect(says(page, STUCK)).toBeVisible();
    await tap(page, "Main sendiri");
    await expect(card(page)).toHaveCount(0);
    expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
  });

  for (const [result, text] of [
    ["ok", SIGNED_IN],
    ["batal", NOT_IN],
    ["coba-lagi", NOT_IN],
    ["akun-lain", "HP ini masih masuk dengan akun di bawah."],
  ] as const) {
    test(`back from Google with ${result}: a clear answer, once`, async ({ page, baseURL }) => {
      await seed(page, { mark: true });
      if (result === "ok" || result === "akun-lain") {
        await devSignIn(page, baseURL!, newName());
      }
      await page.goto(`/?masuk=${result}`);
      await expect(says(page, text)).toBeVisible();
      await expect(page).toHaveURL("/");
      await faded(page);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      if (text === NOT_IN) {
        await tap(page, "Oke");
        await expect(button(page, "Masuk")).toBeVisible();
      }

      await page.reload();
      await expect(button(page, "Main")).toBeVisible();
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      if (result === "ok" || result === "akun-lain") {
        await joined(page);
      } else {
        expect((await stored(page)).save).toBe(SAVE);
      }
    });
  }

  // The map of World 1, of a save that has its child.
  const toShift = async (page: Page, stage: RegExp) => {
    await tap(page, "Main");
    await tapWhenReady(page, page.getByRole("button", { name: stage }));
    const results = page.waitForEvent("requestfinished", (request) =>
      request.url().includes("/assets/results-"),
    );
    await tap(page, "Mulai");
    await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
    return results;
  };
  // Two customers pass a stage with one star.
  const pass = async (page: Page) => {
    await serveCustomer(page);
    await serveCustomer(page);
    await endShift(page);
    await tap(page, "Lanjut");
  };
  const STAGE_1 = /^Warung 1-1, main berikutnya/;
  const NEW_CHILD = SAVE.replace('"1-1":{"stars":3,"gold":false}', "");

  test("a star earned in one browser is there in a second one, with the child", async ({
    page,
    baseURL,
    browser,
  }) => {
    const name = newName();
    await standInForGoogle(page, baseURL!, name);
    await page.goto("/");
    await tap(page, "Masuk");
    await tap(page, "Masuk dengan Google");
    // Back from "Google" first, as the page moves.
    await expect(says(page, SIGNED_IN)).toBeVisible();
    await joined(page);
    await tap(page, "Tutup");

    await newPlayer(page, () => tap(page, "Lewati"));
    await pass(page);
    await expect.poll(() => inAccount(page)).toEqual(["1-1"]);

    const other = await browser.newContext({
      baseURL: baseURL!,
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      serviceWorkers: "block",
    });
    const second = await other.newPage();
    second.on("pageerror", (error) => errors.push(String(error)));
    await second.clock.install();
    await standInForGoogle(second, baseURL!, name);
    await second.goto("/");
    await tap(second, "Masuk");
    await tap(second, "Masuk dengan Google");
    await expect(says(second, SIGNED_IN)).toBeVisible();
    await expect.poll(async () => (await savedOf(second)).player).toBe("tala");
    expect((await savedOf(second)).progress).toEqual((await savedOf(page)).progress);
    await tap(second, "Tutup");
    // Straight to the map, without the opening.
    await tap(second, "Main");
    await expect(button(second, "Ganti pemain. Sekarang Tala")).toBeVisible();
    await expect(
      second.getByRole("button", { name: /^Warung 1-2, main berikutnya/ }),
    ).toBeVisible();
    await other.close();
  });

  for (const later of ["when the internet returns", "at the next start"] as const) {
    test(`a shift without internet reaches the account ${later}`, async ({
      page,
      context,
      baseURL,
    }) => {
      await seed(page, { mark: true, save: NEW_CHILD });
      await devSignIn(page, baseURL!, newName());
      const puts: Array<string> = [];
      page.on("request", (request) => {
        if (request.method() === "PUT") {
          puts.push(request.url());
        }
      });
      await page.goto("/");
      await joined(page);
      // A shift with internet first, as a blocked service worker keeps no file for the end of a shift.
      await toShift(page, STAGE_1);
      await pass(page);
      await expect.poll(() => inAccount(page)).toEqual(["1-1"]);
      puts.length = 0;
      await tapWhenReady(page, page.getByRole("button", { name: /^Warung 1-2, main berikutnya/ }));
      await tap(page, "Mulai");
      await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();

      await context.setOffline(true);
      await pass(page);
      expect(Object.keys((await savedOf(page)).progress)).toEqual(["1-1", "1-2"]);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(puts).toEqual([]);

      if (later === "when the internet returns") {
        await context.setOffline(false);
        await expect.poll(() => inAccount(page)).toEqual(["1-1", "1-2"]);
        return;
      }
      // The game is closed, and opened again with the internet back.
      await page.close();
      await context.setOffline(false);
      const again = await context.newPage();
      await again.goto("/");
      await expect.poll(() => inAccount(again)).toEqual(["1-1", "1-2"]);
    });
  }

  test("a server that fails never stops a shift, and says nothing", async ({ page, baseURL }) => {
    await seed(page, { mark: true, save: NEW_CHILD });
    await devSignIn(page, baseURL!, newName());
    await page.goto("/");
    await joined(page);
    let failed = 0;
    await page.route("**/api/profiles/*/progress", (route) => {
      failed++;
      return route.fulfill({
        status: 503,
        contentType: "application/json",
        body: '{"_tag":"ServiceUnavailableError"}',
      });
    });
    await toShift(page, STAGE_1);
    await pass(page);
    await expect.poll(() => failed).toBe(1);
    await expect(button(page, "Warung 1-2, main berikutnya, belum ada bintang")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(Object.keys((await savedOf(page)).progress)).toEqual(["1-1"]);
  });

  test("Keluar from the map of a later world goes to the title", async ({ page, baseURL }) => {
    const passed = { stars: 2, gold: false };
    const progress = { "1-1": passed, "1-2": passed, "1-3": passed, "1-4": passed };
    await seed(page, {
      mark: true,
      save: JSON.stringify({ ...JSON.parse(SAVE), progress }),
    });
    await devSignIn(page, baseURL!, newName());
    await page.goto("/");
    await joined(page);
    await tap(page, "Main");
    // The scene before World 2.
    await tap(page, "Lewati");
    await tap(page, "Pengaturan");
    await tap(page, "Untuk orang tua");
    await tap(page, "Keluar");
    await expect(button(page, "Masuk dengan Google")).toBeVisible();
    await tap(page, "Tutup");
    await expect(button(page, "Main")).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await savedOf(page)).toEqual(CLEARED);
  });

  test("a guest downloads nothing of the account and sends nothing", async ({ page, context }) => {
    const asked: Array<string> = [];
    page.on("request", (request) => asked.push(new URL(request.url()).pathname));
    await page.goto("/");
    await newPlayer(page, () => tap(page, "Lewati"));
    await pass(page);
    await context.setOffline(true);
    await context.setOffline(false);
    // Real time, for a download that would start by itself.
    await page.waitForTimeout(1000);
    expect(
      asked.filter((path) => /^\/(api|auth)\/|\/assets\/(app|AccountCard)-/.test(path)),
    ).toEqual([]);
  });

  test("an unknown result is ignored", async ({ page }) => {
    await page.goto("/?masuk=lain");
    await expect(button(page, "Masuk")).toBeVisible();
    await page.clock.runFor(2000);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL("/?masuk=lain");
  });

  test("with the keyboard: the focus stays on the card, and comes back", async ({
    page,
    browserName,
  }) => {
    const key = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
    await page.goto("/");
    await expect(page.locator("#loading")).toHaveCount(0);
    // Main is before it.
    await page.keyboard.press(key);
    await page.keyboard.press(key);
    await expect(button(page, "Masuk")).toBeFocused();
    await expect(button(page, "Masuk")).toHaveCSS("outline-style", "solid");
    await page.clock.runFor(700);
    await page.keyboard.press("Enter");
    await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
    for (const name of ["Masuk dengan Google", "Ketentuan", "Privasi"]) {
      await page.keyboard.press(key);
      await expect(card(page).locator(":focus")).toHaveAccessibleName(name);
      await expect(card(page).locator(":focus")).toHaveCSS("outline-style", "solid");
    }
    // Past the last one the focus leaves the page or wraps. It never reaches what is under the card.
    await page.keyboard.press(key);
    expect(
      await page.evaluate(() => {
        const at = document.activeElement;
        return at === document.body || !!at?.closest("dialog.account");
      }),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(card(page)).toHaveCount(0);
    await expect(button(page, "Masuk")).toBeFocused();
  });

  test.describe("the consent text", () => {
    const text = (page: Page) => card(page).getByRole("region", { name: "Untuk orang tua" });
    const box = (page: Page) => card(page).getByRole("checkbox");
    const toEnd = (page: Page) =>
      text(page).evaluate((area) => area.scrollTo(0, area.scrollHeight));
    const me = async (page: Page): Promise<unknown> => (await page.request.get("/api/me")).json();
    const openCard = async (page: Page) => {
      await tap(page, "Pengaturan");
      await tap(page, "Untuk orang tua");
    };
    // A parent who has not agreed, on the title with the card open.
    const newParent = async (page: Page, baseURL: string) => {
      const name = newName();
      await seed(page, { mark: true });
      await devSignIn(page, baseURL, name, { agreed: false });
      await page.goto("/");
      await openCard(page);
      await expect(text(page)).toBeVisible();
      return name;
    };
    const tickAndRead = async (page: Page) => {
      await box(page).check();
      await toEnd(page);
      await expect(button(page, "Setuju")).toBeEnabled();
    };

    test("after sign-in: word for word, and Setuju stores only once it is read and ticked", async ({
      page,
      baseURL,
      browser,
    }) => {
      const name = newName();
      await standInForGoogle(page, baseURL!, name, { agreed: false });
      await seed(page);
      await page.goto("/");
      await tap(page, "Masuk");
      await tap(page, "Masuk dengan Google");
      await expect(text(page)).toBeVisible();

      const doc = await readFile(
        new URL("../docs/privacy-and-consent.md", import.meta.url),
        "utf8",
      );
      const quoted = doc
        .split("\n## ")[1]!
        .split("\n")
        .filter((line) => line.startsWith(">"))
        .map((line) => line.replace(/^>( (- |☐ )?)?/, "").replaceAll(/\*\*|\[|\]/g, ""))
        .join(" ");
      const oneLine = (words: string) => words.replaceAll(/\s+/g, " ").trim();
      expect(oneLine(await card(page).innerText())).toBe(oneLine(quoted));
      for (const [link, href] of [
        ["Ketentuan", "/ketentuan"],
        ["Privasi", "/privasi"],
      ] as const) {
        await expect(text(page).getByRole("link", { name: link })).toHaveAttribute("href", href);
      }
      // "Tidak setuju" is the way out.
      await expect(button(page, "Keluar")).toHaveCount(0);

      await expect(box(page)).not.toBeChecked();
      await expect(button(page, "Setuju")).toBeDisabled();
      await page.clock.runFor(700);
      await box(page).check();
      await expect(says(page, "Geser teks sampai akhir dulu.")).toBeVisible();
      await expect(button(page, "Setuju")).toBeDisabled();
      await toEnd(page);
      await expect(says(page, "Geser teks sampai akhir dulu.")).toHaveCount(0);
      await box(page).uncheck();
      await expect(button(page, "Setuju")).toBeDisabled();
      await box(page).check();
      expect(await me(page)).toMatchObject({ consentNeeded: true, profile: null });

      await tap(page, "Setuju");
      await expect(says(page, SIGNED_IN)).toBeVisible();
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
      // Then the stars of this device join the account.
      await joined(page);
      const agreed = await me(page);
      expect(agreed).toMatchObject({
        consentNeeded: false,
        profile: { player: "tala", results: [{ stageId: "1-1", stars: 3, gold: false }] },
      });

      // A second device is not asked again.
      const other = await browser.newContext({
        baseURL: baseURL!,
        viewport: { width: 844, height: 390 },
        hasTouch: true,
        serviceWorkers: "block",
      });
      const second = await other.newPage();
      await second.clock.install();
      await seed(second, { mark: true });
      await devSignIn(second, baseURL!, name, { agreed: false });
      await second.goto("/");
      await openCard(second);
      await expect(says(second, SIGNED_IN)).toBeVisible();
      await expect(second.getByRole("checkbox")).toHaveCount(0);
      expect(await me(second)).toEqual(agreed);
      await other.close();
    });

    test("Tidak setuju: signed out, the mark gone, the save byte for byte", async ({
      page,
      context,
      baseURL,
    }) => {
      const name = await newParent(page, baseURL!);
      await tap(page, "Tidak setuju");
      await expect(button(page, "Masuk dengan Google")).toBeVisible();
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
      expect(await stored(page)).toEqual({ save: SAVE, mark: null });
      expect(await context.cookies()).toEqual([]);
      expect((await page.request.get("/api/me")).status()).toBe(401);
      await closeCard(page);
      await expect(button(page, "Masuk")).toBeVisible();

      await devSignIn(page, baseURL!, name, { agreed: false });
      expect(await me(page)).toMatchObject({ consentNeeded: true, profile: null });
    });

    test("closed or reloaded: nothing changes, and it comes again with the card", async ({
      page,
      baseURL,
    }) => {
      await newParent(page, baseURL!);
      await tickAndRead(page);
      await tap(page, "Kembali ke pengaturan");
      await tap(page, "Untuk orang tua");
      await expect(text(page)).toBeVisible();
      await expect(box(page)).not.toBeChecked();
      await expect(button(page, "Setuju")).toBeDisabled();

      await page.reload();
      // Not over the game.
      await tap(page, "Main");
      await expect(page.getByRole("button", { name: /^Warung 1-2/ })).toBeVisible();
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.reload();
      await openCard(page);
      await expect(text(page)).toBeVisible();
      expect(await me(page)).toMatchObject({ consentNeeded: true, profile: null });
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
    });

    test("no internet and 503 say so, and the answer can be given again", async ({
      page,
      context,
      baseURL,
    }) => {
      await newParent(page, baseURL!);
      await tickAndRead(page);
      const saidAndStayed = async (words: string) => {
        await expect(says(page, words)).toBeVisible();
        await tap(page, "Oke");
        await expect(says(page, words)).toHaveCount(0);
        await expect(box(page)).toBeChecked();
        await expect(button(page, "Setuju")).toBeEnabled();
        expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
      };

      await context.setOffline(true);
      for (const name of ["Setuju", "Tidak setuju"]) {
        await tap(page, name);
        await saidAndStayed(OFFLINE);
      }
      await context.setOffline(false);
      await page.route("**/api/consent", (route) =>
        route.fulfill({
          status: 503,
          contentType: "application/json",
          body: '{"_tag":"ServiceUnavailableError"}',
        }),
      );
      for (const name of ["Setuju", "Tidak setuju"]) {
        await tap(page, name);
        await saidAndStayed(STUCK);
      }
      await page.unroute("**/api/consent");
      expect(await me(page)).toMatchObject({ consentNeeded: true, profile: null });
      await tap(page, "Setuju");
      await expect(says(page, SIGNED_IN)).toBeVisible();
    });

    for (const [first, method] of [
      ["Setuju", "POST"],
      ["Tidak setuju", "DELETE"],
    ] as const) {
      test(`while "${first}" is on its way, no other answer can be given`, async ({
        page,
        baseURL,
      }) => {
        await newParent(page, baseURL!);
        await tickAndRead(page);
        const sent: Array<string> = [];
        let release = () => {};
        const held = new Promise<void>((resolve) => {
          release = resolve;
        });
        await page.route("**/api/consent", async (route) => {
          sent.push(route.request().method());
          await held;
          await route.continue();
        });
        const answers = card(page).locator(".consent-buttons button");
        const allOff = async () => {
          await expect(answers).toHaveCount(2);
          for (const answer of await answers.all()) {
            await expect(answer).toBeDisabled();
            await answer.click({ force: true });
          }
          await expect(box(page)).toBeDisabled();
        };

        await tap(page, first);
        await expect.poll(() => sent).toEqual([method]);
        await allOff();
        // The state is not the card's: one that is opened again has it too.
        await tap(page, "Kembali ke pengaturan");
        await tap(page, "Untuk orang tua");
        await allOff();

        release();
        await expect(
          first === "Setuju" ? says(page, SIGNED_IN) : button(page, "Masuk dengan Google"),
        ).toBeVisible();
        expect(sent).toEqual([method]);
      });
    }

    test("a Setuju that was written but answered 503 is never followed by a decline", async ({
      page,
      baseURL,
    }) => {
      await newParent(page, baseURL!);
      await tickAndRead(page);
      const stuck = {
        status: 503,
        contentType: "application/json",
        body: '{"_tag":"ServiceUnavailableError"}',
      };
      // The Worker does it, and the answer is lost. Then /api/me has no answer either.
      await page.route("**/api/consent", async (route) => {
        await route.fetch();
        await route.fulfill(stuck);
      });
      await page.route("**/api/me", (route) => route.fulfill(stuck));
      await tap(page, "Setuju");
      await expect(says(page, STUCK)).toBeVisible();
      await tap(page, "Oke");
      await expect(text(page)).toBeVisible();

      await page.unroute("**/api/me");
      await page.unroute("**/api/consent");
      const sent: Array<string> = [];
      page.on("request", (request) => sent.push(request.method()));
      await tap(page, "Tidak setuju");
      await expect(says(page, SIGNED_IN)).toBeVisible();
      expect(sent).not.toContain("DELETE");
      expect(await me(page)).toMatchObject({ consentNeeded: false, profile: { results: [] } });
    });

    test("a session that ended meanwhile goes back to sign-in", async ({
      page,
      context,
      baseURL,
    }) => {
      await newParent(page, baseURL!);
      await tickAndRead(page);
      await context.clearCookies();
      await tap(page, "Setuju");
      await expect(button(page, "Masuk dengan Google")).toBeVisible();
      await expect(text(page)).toHaveCount(0);
      expect(await stored(page)).toEqual({ save: SAVE, mark: null });
    });

    test("a newer text on the server reloads into the newer version", async ({ page, baseURL }) => {
      await newParent(page, baseURL!);
      await page.route("**/api/consent", (route) =>
        route.fulfill({
          status: 409,
          contentType: "application/json",
          body: '{"_tag":"ConsentVersionError","currentVersion":2}',
        }),
      );
      await tickAndRead(page);
      // With no newer version to load, it says that something is stuck.
      await tap(page, "Setuju");
      await expect(says(page, STUCK)).toBeVisible();
      await tap(page, "Oke");

      // A newer version that waits to take over.
      await page.evaluate(() => {
        const worker = navigator.serviceWorker;
        const waiting = {
          postMessage: () => worker.dispatchEvent(new Event("controllerchange")),
        };
        const registration = { active: {}, waiting, installing: null, update: async () => {} };
        Object.assign(worker, { getRegistration: async () => registration });
      });
      const reloaded = page.waitForEvent("load");
      await tap(page, "Setuju");
      await reloaded;
      await expect(button(page, "Main")).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
    });

    test("with the keyboard: the text scrolls, and the focus stays on the card", async ({
      page,
      browserName,
      baseURL,
    }) => {
      const key = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
      await newParent(page, baseURL!);
      await page.clock.runFor(700);
      const focused = card(page).locator(":focus");
      const next = async (name: string, ring = focused) => {
        await page.keyboard.press(key);
        await expect(focused).toHaveAccessibleName(name);
        await expect(ring).toHaveCSS("outline-style", "solid");
      };
      await card(page).getByRole("button", { name: "Tutup" }).focus();
      await next("Untuk orang tua");
      await expect(text(page)).toBeFocused();
      await page.keyboard.press("End");
      // A link's ring goes round its words.
      await next("Ketentuan", focused.locator("span"));
      await next("Privasi", focused.locator("span"));
      await next(
        "Saya orang tua atau wali anak ini. Saya setuju dengan Ketentuan, dan setuju data di atas disimpan.",
      );
      await page.keyboard.press("Space");
      await next("Tidak setuju");
      await next("Setuju");
      await page.keyboard.press(key);
      expect(
        await page.evaluate(() => {
          const at = document.activeElement;
          return at === document.body || !!at?.closest("dialog.account");
        }),
      ).toBe(true);
      await button(page, "Setuju").focus();
      await page.keyboard.press("Enter");
      await expect(says(page, SIGNED_IN)).toBeVisible();
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
    });

    // The last two are upright, where the game is drawn sideways.
    for (const [width, height] of [
      [640, 360],
      [667, 331],
      [844, 390],
      [1024, 768],
      [390, 844],
      [320, 568],
    ] as const) {
      test(`scrolls, with the box and both buttons in view at ${width} x ${height}`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width, height });
        // A phone that cannot lock landscape, as iPhone Safari.
        await page.addInitScript(() => {
          Object.assign(Element.prototype, { requestFullscreen: undefined });
          Object.defineProperty(ScreenOrientation.prototype, "lock", {
            configurable: true,
            value: undefined,
          });
        });
        await seed(page, { mark: true });
        await devSignIn(page, baseURL!, newName(), { agreed: false });
        await page.goto("/");
        if (height > width) {
          await tapWhenReady(page, page.getByRole("dialog").getByRole("button", { name: "Main" }));
        }
        await openCard(page);
        await expect(text(page)).toBeVisible();
        await page.clock.runFor(1000);
        const controls =
          ".consent-agree, .consent-buttons button, .account-consent .settings-head button";
        await expect.poll(() => faultsOf(page, controls)).toEqual([]);
        expect(
          await text(page).evaluate((area) => area.scrollHeight - area.clientHeight),
        ).toBeGreaterThan(50);
        const axe = async () => {
          await faded(page);
          const { violations } = await new AxeBuilder({ page }).include("dialog.account").analyze();
          expect(violations).toEqual([]);
        };
        await axe();

        await tickAndRead(page);
        await expect.poll(() => faultsOf(page, controls)).toEqual([]);
        await expect.poll(() => faultsOf(page, ".consent-text a")).toEqual([]);
        await axe();
      });
    }
  });

  test.describe("whose stars they are", () => {
    const SAME = "Apakah ini bintang anak yang sama?";
    const SURE = "Hapus bintang di HP ini?";
    const OTHER = "Bintang di HP ini berasal dari akun lain.";
    // 5 stars, none of them on the stage of SAVE, which has 3.
    const RESULTS = [
      { stageId: "1-2", stars: 3, gold: true },
      { stageId: "1-3", stars: 2, gold: false },
    ];
    const question = (page: Page) => card(page).getByRole("group", { name: SAME });
    // One side of the question, by its words.
    const side = (page: Page, where: string) =>
      card(page).locator(".whose-sides > div").filter({ hasText: where }).locator("dd");
    const openCard = async (page: Page) => {
      await tap(page, "Pengaturan");
      await tap(page, "Untuk orang tua");
    };
    // A parent whose account has stars, and a device with `save`, at the start of the game.
    const start = async (
      page: Page,
      baseURL: string,
      { save = SAVE, results = RESULTS, name = newName() } = {},
    ) => {
      await seed(page, { mark: true, save });
      await devSignIn(page, baseURL, name);
      const me: { profile: { id: string } } = await (await page.request.get("/api/me")).json();
      const sent = await page.request.put(`/api/profiles/${me.profile.id}/progress`, {
        data: { player: "bimo", results },
        headers: { origin: baseURL },
      });
      expect(sent.status()).toBe(200);
      await page.goto("/");
    };

    test("Gabungkan: the card comes by itself, and both sides get the best of both", async ({
      page,
      baseURL,
    }) => {
      await start(page, baseURL!);
      await expect(question(page)).toBeVisible();
      await expect(side(page, "Di HP ini")).toHaveText("3 bintang");
      await expect(side(page, "Di akun Anda")).toHaveText("5 bintang");
      // The wrong account can still be left.
      await expect(button(page, "Keluar")).toBeVisible();
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
      expect(await inAccount(page)).toEqual(["1-2", "1-3"]);

      await tap(page, "Gabungkan");
      await expect(question(page)).toHaveCount(0);
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
      await expect.poll(() => inAccount(page)).toEqual(["1-1", "1-2", "1-3"]);
      await joined(page);
      expect(Object.keys((await savedOf(page)).progress).sort()).toEqual(["1-1", "1-2", "1-3"]);
      // A guest's choice goes with the stars.
      expect((await savedOf(page)).player).toBe("tala");
    });

    test("Pakai akun: asks once more, going back changes nothing, then takes the account's", async ({
      page,
      baseURL,
    }) => {
      await start(page, baseURL!);
      await page.evaluate(() => localStorage.setItem("larismanis.save.broken", "{"));
      await tap(page, "Pakai akun");
      await expect(says(page, SURE)).toBeVisible();
      await expect(says(page, "3 bintang di HP ini akan dihapus")).toBeVisible();
      // Read first: the button that removes is not the one with the focus, nor the first.
      await expect(card(page).locator(".whose")).toBeFocused();
      await expect(card(page).locator(".whose-buttons button")).toHaveText([
        "Jangan hapus",
        "Hapus bintang",
      ]);
      await tap(page, "Jangan hapus");
      await expect(question(page)).toBeVisible();
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });

      await tap(page, "Pakai akun");
      // A second tap on the same spot, at once, removes nothing.
      await button(page, "Hapus bintang").tap();
      await expect(says(page, SURE)).toBeVisible();
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
      await tap(page, "Hapus bintang");
      await expect(question(page)).toHaveCount(0);
      await expect(says(page, SURE)).toHaveCount(0);
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
      expect(await savedOf(page)).toEqual({
        ...CLEARED,
        clears: undefined,
        player: "bimo",
        progress: { "1-2": { stars: 3, gold: true }, "1-3": { stars: 2, gold: false } },
        profileId: expect.any(String),
      });
      expect(await page.evaluate(() => localStorage.getItem("larismanis.save.broken"))).toBeNull();
      expect(await inAccount(page)).toEqual(["1-2", "1-3"]);
    });

    test("new numbers take the second question back, and the focus stays on the card", async ({
      page,
      baseURL,
    }) => {
      await start(page, baseURL!);
      await tap(page, "Pakai akun");
      await expect(says(page, SURE)).toBeVisible();
      await button(page, "Hapus bintang").focus();
      // Another tab earns a star, and then the internet returns.
      await anotherStar(page);
      await online(page);
      await expect(question(page)).toBeFocused();
      await expect(side(page, "Di HP ini")).toHaveText("4 bintang");
      await expect(says(page, SURE)).toHaveCount(0);
    });

    // A star that another tab earned.
    const anotherStar = (page: Page) =>
      page.evaluate(() => {
        const save = JSON.parse(localStorage.getItem("larismanis.save")!);
        save.progress["1-4"] = { stars: 1, gold: false };
        localStorage.setItem("larismanis.save", JSON.stringify(save));
      });
    const online = (page: Page) => page.evaluate(() => dispatchEvent(new Event("online")));
    // The session ends, and the game hears of it. A guest then has no question.
    const sessionEnds = async (page: Page) => {
      await page.context().clearCookies();
      const heard = page.waitForResponse("**/api/me");
      await online(page);
      await heard;
      await expect.poll(async () => (await stored(page)).mark).toBeNull();
    };

    test("a question that goes by itself leaves the focus on the card", async ({
      page,
      baseURL,
    }) => {
      await start(page, baseURL!);
      await expect(question(page)).toBeVisible();
      await button(page, "Gabungkan").focus();
      await sessionEnds(page);
      await expect(question(page)).toHaveCount(0);
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
    });

    test("an answer to numbers that changed keeps the focus on the question", async ({
      page,
      baseURL,
    }) => {
      await start(page, baseURL!);
      await expect(question(page)).toBeVisible();
      await page.clock.runFor(700);
      await anotherStar(page);
      await button(page, "Gabungkan").focus();
      await page.keyboard.press("Enter");
      await expect(side(page, "Di HP ini")).toHaveText("4 bintang");
      await expect(question(page)).toBeFocused();
      expect((await savedOf(page)).profileId).toBeNull();
    });

    test("no card comes for a question that went while a shift ran", async ({ page, baseURL }) => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/api/me", async (route) => {
        await held;
        await route.continue();
      });
      const asked = page.waitForRequest("**/api/me");
      await start(page, baseURL!);
      await asked;
      await tap(page, "Main");
      await tapWhenReady(page, page.getByRole("button", { name: /^Warung 1-2/ }));
      await tap(page, "Mulai");
      await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
      const answered = page.waitForResponse("**/api/me");
      release();
      await answered;
      await page.waitForTimeout(500);
      await sessionEnds(page);

      await tap(page, "Jeda");
      await tap(page, "Peta");
      await expect(button(page, "Pengaturan")).toBeVisible();
      await page.waitForTimeout(500);
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("no card comes for a question that went while the card downloaded", async ({
      page,
      baseURL,
    }) => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/assets/AccountCard-*.js", async (route) => {
        await held;
        await route.continue();
      });
      const asked = page.waitForRequest("**/assets/AccountCard-*.js");
      await start(page, baseURL!);
      await asked;
      await sessionEnds(page);
      const loaded = page.waitForResponse("**/assets/AccountCard-*.js");
      release();
      await loaded;
      await page.waitForTimeout(500);
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });

    test("another account's save is asked about, also for an account without stars", async ({
      page,
      baseURL,
    }) => {
      await seed(page, { mark: true, save: JOINED });
      await devSignIn(page, baseURL!, newName());
      await page.goto("/");
      await expect(says(page, OTHER)).toBeVisible();
      await expect(side(page, "Di HP ini")).toHaveText("3 bintang");
      await expect(side(page, "Di akun Anda")).toHaveText("0 bintang");
      expect(await stored(page)).toEqual({ save: JOINED, mark: "1" });
      expect(await inAccount(page)).toEqual([]);

      await tap(page, "Gabungkan");
      await expect.poll(() => inAccount(page)).toEqual(["1-1"]);
      await joined(page);
      expect((await savedOf(page)).profileId).not.toBe("p1");
    });

    test("reloaded or closed: nothing changes, and after a close it stays away", async ({
      page,
      baseURL,
    }) => {
      await start(page, baseURL!);
      await expect(question(page)).toBeVisible();
      await page.reload();
      await expect(question(page)).toBeVisible();

      await closeCard(page);
      await tap(page, "Main");
      // The scene before the map is not one for a child who has a star.
      await expect(button(page, "Pengaturan")).toBeVisible();
      await page.evaluate(() => dispatchEvent(new Event("online")));
      await page.waitForTimeout(500);
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
      expect(await inAccount(page)).toEqual(["1-2", "1-3"]);
      await openCard(page);
      await expect(question(page)).toBeVisible();
    });

    test("an answer that comes during a shift waits for the map", async ({ page, baseURL }) => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/api/me", async (route) => {
        await held;
        await route.continue();
      });
      const asked = page.waitForRequest("**/api/me");
      // Not page.request, which the route does not hold.
      await start(page, baseURL!);
      await asked;
      await tap(page, "Main");
      await tapWhenReady(page, page.getByRole("button", { name: /^Warung 1-2/ }));
      await tap(page, "Mulai");
      await expect(page.getByLabel(/pelanggan terlayani$/)).toBeVisible();
      const answered = page.waitForResponse("**/api/me");
      release();
      await answered;
      await page.waitForTimeout(500);
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);

      await tap(page, "Jeda");
      await tap(page, "Peta");
      await expect(question(page)).toBeVisible();
    });

    test("a tap while the card downloads does not give it up", async ({ page, baseURL }) => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/assets/AccountCard-*.js", async (route) => {
        await held;
        await route.continue();
      });
      const asked = page.waitForRequest("**/assets/AccountCard-*.js");
      await start(page, baseURL!);
      await asked;
      await tap(page, "Main");
      await expect(button(page, "Pengaturan")).toBeVisible();
      release();
      await expect(question(page)).toBeVisible();
    });

    test("with the keyboard: both questions, and the focus stays on the card", async ({
      page,
      browserName,
      baseURL,
    }) => {
      const key = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
      await start(page, baseURL!);
      await expect(question(page)).toBeVisible();
      await page.clock.runFor(700);
      const focused = card(page).locator(":focus");
      const next = async (name: string) => {
        await page.keyboard.press(key);
        await expect(focused).toHaveAccessibleName(name);
        await expect(focused).toHaveCSS("outline-style", "solid");
      };
      await card(page).getByRole("button", { name: "Tutup" }).focus();
      await next("Keluar");
      await next("Gabungkan");
      await next("Pakai akun");
      await page.keyboard.press("Enter");
      await expect(says(page, SURE)).toBeVisible();
      await expect(card(page).locator(".whose")).toBeFocused();
      await page.clock.runFor(700);
      await next("Jangan hapus");
      await next("Hapus bintang");
      await page.keyboard.press(key);
      expect(
        await page.evaluate(() => {
          const at = document.activeElement;
          return at === document.body || !!at?.closest("dialog.account");
        }),
      ).toBe(true);
      await page.keyboard.press("Escape");
      await expect(card(page)).toHaveCount(0);
      expect(await stored(page)).toEqual({ save: SAVE, mark: "1" });
    });

    // The last two are upright, where the game is drawn sideways.
    for (const [width, height] of [
      [640, 360],
      [667, 331],
      [844, 390],
      [1024, 768],
      [390, 844],
      [320, 568],
    ] as const) {
      test(`both questions fit at ${width} x ${height}`, async ({ page, baseURL }) => {
        await page.setViewportSize({ width, height });
        // A phone that cannot lock landscape, as iPhone Safari.
        await page.addInitScript(() => {
          Object.assign(Element.prototype, { requestFullscreen: undefined });
          Object.defineProperty(ScreenOrientation.prototype, "lock", {
            configurable: true,
            value: undefined,
          });
        });
        // The tallest: a long email, and the line about another account.
        await start(page, baseURL!, { save: JOINED, name: `${newName()}.${newName()}` });
        if (height > width) {
          await tapWhenReady(page, page.getByRole("dialog").getByRole("button", { name: "Main" }));
        }
        await expect(says(page, OTHER)).toBeVisible();
        const fits = async () => {
          await page.clock.runFor(1000);
          // Every button on the screen and tappable, and so all that lies between them too.
          await expect.poll(() => cardFaults(page)).toEqual([]);
          expect(
            await card(page).evaluate((dialog) =>
              // The parts with words. The buttons have tap areas that reach past them.
              [...dialog.querySelectorAll("h2, h3, p, dt, dd, span, .lm-button")].flatMap((one) =>
                one.clientWidth > 0 && one.scrollWidth > one.clientWidth + 1
                  ? [one.outerHTML.slice(0, 80)]
                  : [],
              ),
            ),
          ).toEqual([]);
          await faded(page);
          const { violations } = await new AxeBuilder({ page }).include("dialog.account").analyze();
          expect(violations).toEqual([]);
        };
        await fits();
        await tap(page, "Pakai akun");
        await expect(says(page, SURE)).toBeVisible();
        await fits();
      });
    }

    for (const whose of ["a guest's", "another account's"] as const) {
      test(`Hapus akun without an answer: the account goes, and ${whose} stars stay`, async ({
        page,
        baseURL,
      }) => {
        await page.setViewportSize({ width: 640, height: 360 });
        const name = `${newName()}.${newName()}`;
        await standInForGoogle(page, baseURL!, name);
        let save = SAVE;
        if (whose === "another account's") {
          // The profile of another parent, who is not signed in here.
          await devSignIn(page, baseURL!, newName());
          const other: { profile: { id: string } } = await (
            await page.request.get("/api/me")
          ).json();
          save = SAVE.replace('"profileId":null', `"profileId":"${other.profile.id}"`);
          await page.context().clearCookies();
        }
        await start(page, baseURL!, { save, name });
        await expect(question(page)).toBeVisible();
        const parent = parentOf(`${name}@dev.test`);
        // In the row of the title, a finger from the title and from the close button.
        const fits = async () => {
          await page.clock.runFor(1000);
          await expect
            .poll(() => faultsOf(page, "dialog.account button, dialog.account a"))
            .toEqual([]);
          const link = (await button(page, "Hapus akun").boundingBox())!;
          const close = (await card(page).getByRole("button", { name: "Tutup" }).boundingBox())!;
          const words = await card(page)
            .locator("h2")
            .evaluate((title) => {
              const range = document.createRange();
              range.selectNodeContents(title);
              return range.getBoundingClientRect().right;
            });
          expect(link.x - words).toBeGreaterThan(48);
          expect(close.x - (link.x + link.width)).toBeGreaterThan(48);
          await faded(page);
          const { violations } = await new AxeBuilder({ page }).include("dialog.account").analyze();
          expect(violations).toEqual([]);
        };
        await fits();
        await tap(page, "Pakai akun");
        await expect(says(page, SURE)).toBeVisible();
        await fits();

        await tap(page, "Hapus akun");
        await tap(page, "Lanjut");
        await expect(says(page, "Hapus akun ini sekarang?")).toBeVisible();
        await tap(page, "Hapus akun");
        await expect(says(page, "Akun Anda sudah dihapus.")).toBeVisible();
        await tap(page, "Oke");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        expect(rowsOf(parent)).toEqual(GONE);
        expect((await stored(page)).save).toBe(save);
      });
    }
  });

  test.describe("Hapus akun", () => {
    const LOST = "Hapus akun ini?";
    const SURE_DELETE = "Hapus akun ini sekarang?";

    const openCard = async (page: Page) => {
      await tap(page, "Pengaturan");
      await tap(page, "Untuk orang tua");
    };
    // A parent whose phone has its star in the account, with the card open on the title.
    const signedIn = async (page: Page, baseURL: string, name: string) => {
      await seed(page, { mark: true });
      await devSignIn(page, baseURL, name);
      await page.goto("/");
      await joined(page);
      await openCard(page);
      return parentOf(`${name}@dev.test`);
    };
    // "Hapus akun", "Lanjut", and the way back from "Google".
    const toLastQuestion = async (page: Page) => {
      await tap(page, "Hapus akun");
      await tap(page, "Lanjut");
      await expect(says(page, SURE_DELETE)).toBeVisible();
    };
    // "Google" answers with this, and signs nobody in.
    const googleSays = (page: Page, result: string) =>
      page.route("**/auth/google/start", (route) =>
        route.fulfill({
          contentType: "text/html",
          body: `<meta http-equiv="refresh" content="0;url=/?masuk=${result}">`,
        }),
      );
    const told = async (page: Page, text: string) => {
      await expect(says(page, text)).toBeVisible();
      await tap(page, "Oke");
    };

    test("says what is lost, asks after Google, and then takes the account and the stars", async ({
      page,
      baseURL,
    }) => {
      const name = newName();
      await standInForGoogle(page, baseURL!, name);
      const parent = await signedIn(page, baseURL!, name);
      // From the map, and it ends on the title.
      await closeCard(page);
      await tap(page, "Main");
      await openCard(page);
      expect(rowsOf(parent)).toMatchObject({ parents: 1, profiles: 1, stars: 1 });

      await tap(page, "Hapus akun");
      await expect(says(page, "Semua bintang di akun ini juga hilang di semua HP")).toBeVisible();
      await tap(page, "Jangan hapus");
      await expect(says(page, SIGNED_IN)).toBeVisible();
      await toLastQuestion(page);
      await expect(says(page, `${name}@dev.test`)).toBeVisible();
      expect(rowsOf(parent)).toMatchObject({ parents: 1, stars: 1 });

      await tap(page, "Hapus akun");
      await told(page, "Akun Anda sudah dihapus.");
      await expect(button(page, "Masuk")).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(rowsOf(parent)).toEqual(GONE);
      expect(await savedOf(page)).toEqual(CLEARED);
      expect((await stored(page)).mark).toBeNull();

      // The same parent again: a new account without a star, and the consent text first.
      await standInForGoogle(page, baseURL!, name, { agreed: false });
      await tap(page, "Masuk");
      await tap(page, "Masuk dengan Google");
      await expect(button(page, "Setuju")).toBeVisible();
      const me: unknown = await (await page.request.get("/api/me")).json();
      expect(me).toMatchObject({ consentNeeded: true, profile: null });
    });

    for (const [how, result, text] of [
      ["a cancelled sign-in", "batal", "Tidak ada yang dihapus."],
      ["another Google account", "akun-lain", "Itu akun Google yang lain. Tidak ada yang dihapus."],
    ] as const) {
      test(`${how}: nothing is deleted, and the parent is told`, async ({ page, baseURL }) => {
        const parent = await signedIn(page, baseURL!, newName());
        const before = await stored(page);
        await googleSays(page, result);
        await tap(page, "Hapus akun");
        await tap(page, "Lanjut");
        await told(page, text);
        // "Oke" leaves the parent on the card. A card that closes is gone after its fade.
        await page.clock.runFor(1000);
        await expect(says(page, SIGNED_IN)).toBeVisible();
        await expect(says(page, SURE_DELETE)).toHaveCount(0);
        expect(rowsOf(parent)).toMatchObject({ parents: 1, stars: 1 });
        expect(await stored(page)).toEqual(before);
      });
    }

    for (const result of ["batal", "ok"] as const) {
      test(`back with "${result}" after the account was deleted: says so, and clears`, async ({
        page,
        baseURL,
      }) => {
        const name = newName();
        await standInForGoogle(page, baseURL!, name);
        const parent = await signedIn(page, baseURL!, name);
        // As after a DELETE whose answer was lost: gone on the server, and the card does not know.
        await page.route("**/auth/google/start", async (route) => {
          database((db) => db.prepare("DELETE FROM parents WHERE id = ?").run(parent));
          if (result === "ok") {
            // A new account, without a star.
            await devSignIn(page, baseURL!, name, { agreed: false });
          }
          await route.fulfill({
            contentType: "text/html",
            body: `<meta http-equiv="refresh" content="0;url=/?masuk=${result}">`,
          });
        });
        await tap(page, "Hapus akun");
        await tap(page, "Lanjut");
        await told(page, "Akun Anda sudah dihapus.");
        await expect.poll(() => savedOf(page)).toEqual(CLEARED);
        expect(rowsOf(parent)).toEqual(GONE);
      });
    }

    test("a sign-in of over 10 minutes ago deletes nothing, and it starts again", async ({
      page,
      baseURL,
    }) => {
      const name = newName();
      await standInForGoogle(page, baseURL!, name);
      const parent = await signedIn(page, baseURL!, name);
      const before = await stored(page);
      await toLastQuestion(page);
      database((db) =>
        db
          .prepare("UPDATE sessions SET signed_in_at = signed_in_at - 660000 WHERE parent_id = ?")
          .run(parent),
      );
      await tap(page, "Hapus akun");
      await told(page, "Sudah lewat 10 menit sejak Anda masuk. Tidak ada yang dihapus.");
      await expect(says(page, LOST)).toBeVisible();
      expect(rowsOf(parent)).toMatchObject({ parents: 1, stars: 1 });
      expect(await stored(page)).toEqual(before);
    });

    test("no internet, a server that fails or a lost answer delete nothing, and a reload asks nothing", async ({
      page,
      baseURL,
      context,
    }) => {
      const name = newName();
      await standInForGoogle(page, baseURL!, name);
      const parent = await signedIn(page, baseURL!, name);
      const before = await stored(page);
      await toLastQuestion(page);
      let fails: "503" | "lost" = "503";
      // The DELETE names the profile in its query.
      const toMe = /\/api\/me(\?|$)/;
      await page.route(toMe, (route) => {
        if (route.request().method() !== "DELETE") {
          return route.continue();
        }
        return fails === "lost"
          ? route.abort()
          : route.fulfill({
              status: 503,
              contentType: "application/json",
              body: '{"_tag":"ServiceUnavailableError"}',
            });
      });
      const UNKNOWN = "Belum ada kabar apakah akun sudah terhapus.";
      await context.setOffline(true);
      await tap(page, "Hapus akun");
      await told(page, "Internetnya putus. Tidak ada yang dihapus.");
      await context.setOffline(false);
      await tap(page, "Hapus akun");
      await told(page, UNKNOWN);
      fails = "lost";
      await tap(page, "Hapus akun");
      await told(page, UNKNOWN);
      // A request left before, so this one cannot say that nothing was deleted.
      await context.setOffline(true);
      await tap(page, "Hapus akun");
      await told(page, UNKNOWN);
      await context.setOffline(false);
      expect(rowsOf(parent)).toMatchObject({ parents: 1, stars: 1 });
      expect(await stored(page)).toEqual(before);

      // With the last question on the card: no load and no way back deletes.
      await page.unroute(toMe);
      await page.reload();
      await expect(button(page, "Main")).toBeVisible();
      await page.clock.runFor(2000);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await openCard(page);
      await expect(says(page, SIGNED_IN)).toBeVisible();
      await expect(says(page, SURE_DELETE)).toHaveCount(0);
      expect(rowsOf(parent)).toMatchObject({ parents: 1, stars: 1 });
    });

    test("with the keyboard: no button has the focus when a question comes", async ({
      page,
      baseURL,
      browserName,
    }) => {
      const key = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
      const name = newName();
      await standInForGoogle(page, baseURL!, name);
      const parent = await signedIn(page, baseURL!, name);
      const question = card(page).locator(".whose");
      const focused = card(page).locator(":focus");
      const enterOn = async (label: string) => {
        await page.keyboard.press(key);
        await expect(focused).toHaveAccessibleName(label);
        await expect(focused).toHaveCSS("outline-style", "solid");
      };
      const open = async () => {
        await card(page).getByRole("button", { name: "Hapus akun" }).focus();
        await page.clock.runFor(700);
        await page.keyboard.press("Enter");
        await expect(question).toBeFocused();
        await expect(question).toHaveAccessibleName(LOST);
      };

      await open();
      await enterOn("Jangan hapus");
      await enterOn("Lanjut");
      await page.clock.runFor(700);
      await page.keyboard.press("Enter");

      await expect(question).toHaveAccessibleName(SURE_DELETE);
      await expect(question).toBeFocused();
      await page.clock.runFor(700);
      await page.keyboard.press("Enter");
      await enterOn("Jangan hapus");
      await page.clock.runFor(700);
      await page.keyboard.press("Enter");
      await expect(card(page).getByRole("button", { name: "Tutup" })).toBeFocused();
      await expect(says(page, SIGNED_IN)).toBeVisible();

      // Escape closes the card, and the last question does not come back.
      await open();
      await page.keyboard.press("Escape");
      await expect(card(page)).toHaveCount(0);
      expect(rowsOf(parent)).toMatchObject({ parents: 1, stars: 1 });
    });

    test("another phone clears on a yes, and one whose session only ended keeps its stars", async ({
      page,
      baseURL,
      browser,
    }) => {
      // Another phone with this parent, with its star in the account.
      const phone = async (name: string) => {
        const other = await browser.newContext({
          baseURL: baseURL!,
          viewport: { width: 844, height: 390 },
          hasTouch: true,
          serviceWorkers: "block",
        });
        const second = await other.newPage();
        second.on("pageerror", (error) => errors.push(String(error)));
        await second.clock.install();
        await seed(second, { mark: true });
        await devSignIn(second, baseURL!, name);
        await second.goto("/");
        await joined(second);
        return { context: other, page: second };
      };
      const name = newName();
      await standInForGoogle(page, baseURL!, name);
      const parent = await signedIn(page, baseURL!, name);
      const same = await phone(name);
      const ended = await phone(newName());
      const kept = (await stored(ended.page)).save;
      await ended.context.clearCookies();

      await toLastQuestion(page);
      await tap(page, "Hapus akun");
      await told(page, "Akun Anda sudah dihapus.");
      expect(rowsOf(parent)).toEqual(GONE);

      await same.page.reload();
      await expect.poll(() => savedOf(same.page)).toEqual(CLEARED);
      // One request after the save, as the game asks again who is signed in.
      await expect.poll(async () => (await stored(same.page)).mark).toBeNull();
      await expect(button(same.page, "Main")).toBeVisible();

      const answered = ended.page.waitForResponse("**/api/profiles/gone");
      await ended.page.reload();
      expect(await (await answered).json()).toEqual({ gone: false });
      await expect(button(ended.page, "Main")).toBeVisible();
      expect((await stored(ended.page)).save).toBe(kept);
      await same.context.close();
      await ended.context.close();
    });

    test("the consent screen has it too, and deletes without agreeing first", async ({
      page,
      baseURL,
    }) => {
      await page.setViewportSize({ width: 640, height: 360 });
      const name = newName();
      await standInForGoogle(page, baseURL!, name, { agreed: false });
      await seed(page, { mark: true });
      await devSignIn(page, baseURL!, name);
      const parent = parentOf(`${name}@dev.test`);
      // As a parent who agreed to an older text.
      database((db) =>
        db.prepare("UPDATE parents SET consent_version = 0 WHERE id = ?").run(parent),
      );
      await page.goto("/");
      await openCard(page);
      await expect(button(page, "Setuju")).toBeVisible();
      await page.clock.runFor(1000);
      await expect.poll(() => faultsOf(page, "dialog.account .consent-buttons button")).toEqual([]);
      await faded(page);
      const { violations } = await new AxeBuilder({ page }).include("dialog.account").analyze();
      expect(violations).toEqual([]);

      await toLastQuestion(page);
      await tap(page, "Hapus akun");
      await told(page, "Akun Anda sudah dihapus.");
      expect(rowsOf(parent)).toEqual(GONE);
      // A guest's stars, which no account ever had.
      expect((await stored(page)).save).toBe(SAVE);
    });

    for (const [width, height] of [
      [640, 360],
      [844, 390],
    ] as const) {
      test(`the card and both questions fit at ${width} x ${height}`, async ({ page, baseURL }) => {
        await page.setViewportSize({ width, height });
        const name = `${newName()}.${newName()}`;
        await standInForGoogle(page, baseURL!, name);
        await signedIn(page, baseURL!, name);
        const fits = async () => {
          await page.clock.runFor(1000);
          await expect
            .poll(() => faultsOf(page, "dialog.account button, dialog.account a"))
            .toEqual([]);
          expect(
            await card(page).evaluate((dialog) =>
              [...dialog.querySelectorAll("h2, h3, p, span, .lm-button")].flatMap((one) =>
                one.clientWidth > 0 && one.scrollWidth > one.clientWidth + 1
                  ? [one.outerHTML.slice(0, 80)]
                  : [],
              ),
            ),
          ).toEqual([]);
          await faded(page);
          const { violations } = await new AxeBuilder({ page }).include("dialog.account").analyze();
          expect(violations).toEqual([]);
        };
        await fits();
        // Far from "Keluar", which a hurried tap may be after.
        const out = (await button(page, "Keluar").boundingBox())!;
        const remove = (await button(page, "Hapus akun").boundingBox())!;
        expect(remove.y - (out.y + out.height)).toBeGreaterThan(48);
        await tap(page, "Hapus akun");
        await expect(says(page, LOST)).toBeVisible();
        await fits();
        await tap(page, "Lanjut");
        await expect(says(page, SURE_DELETE)).toBeVisible();
        await fits();
      });
    }
  });

  test.describe("inside another app", () => {
    test.use({
      userAgent:
        "Mozilla/5.0 (Linux; Android 13; SM-A135F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36 Instagram 400.0.0",
    });

    test("says so before the parent leaves, and still lets them try", async ({ page }) => {
      await page.setViewportSize({ width: 640, height: 360 });
      await page.goto("/");
      await tap(page, "Masuk");
      await expect(says(page, "Google belum bisa dipakai di dalam aplikasi ini.")).toBeVisible();
      await expect(button(page, "Masuk dengan Google")).toBeVisible();
      await expect.poll(() => cardFaults(page)).toEqual([]);
    });
  });

  // The last two are upright, where the game is drawn sideways.
  for (const [width, height] of [
    [640, 360],
    [667, 331],
    [844, 390],
    [1024, 768],
    [390, 844],
    [320, 568],
  ] as const) {
    test(`the title and the card fit at ${width} x ${height}`, async ({ page, baseURL }) => {
      await page.setViewportSize({ width, height });
      // A phone that cannot lock landscape, as iPhone Safari.
      await page.addInitScript(() => {
        Object.assign(Element.prototype, { requestFullscreen: undefined });
        Object.defineProperty(ScreenOrientation.prototype, "lock", {
          configurable: true,
          value: undefined,
        });
      });
      await page.goto("/");
      if (height > width) {
        await tapWhenReady(page, page.getByRole("dialog").getByRole("button", { name: "Main" }));
        await expect(page.getByRole("dialog")).toHaveCount(0);
      }
      await expect(button(page, "Masuk")).toBeVisible();
      await expect.poll(() => titleFaults(page)).toEqual([]);
      const axe = async () => {
        // Past the entrance of a card, which would be read half faded.
        await page.clock.runFor(1000);
        await page.evaluate(() =>
          Promise.allSettled(
            document
              .getAnimations()
              .filter((one) => one.effect?.getTiming().iterations !== Infinity)
              .map((one) => one.finished),
          ),
        );
        await faded(page);
        const { violations } = await new AxeBuilder({ page }).analyze();
        // As accessibility.spec.ts: the game has no main landmark.
        expect(
          violations.filter(({ impact }) => impact === "serious" || impact === "critical"),
        ).toEqual([]);
      };
      await axe();

      await tap(page, "Masuk");
      await expect(says(page, ABOUT)).toBeVisible();
      await expect.poll(() => cardFaults(page)).toEqual([]);
      await axe();

      await devSignIn(page, baseURL!, newName());
      await page.goto("/?masuk=akun-lain");
      if (height > width) {
        await tapWhenReady(page, page.getByRole("dialog").getByRole("button", { name: "Main" }));
      }
      await expect(says(page, SIGNED_IN)).toBeVisible();
      await expect.poll(() => cardFaults(page)).toEqual([]);
      await axe();
      await tap(page, "Tutup");
      await tap(page, "Pengaturan");
      await expect.poll(() => cardFaults(page)).toEqual([]);
      await axe();
    });
  }
});

// What is wrong with the taps of these elements: off the screen, or a tap 23px from the middle, so
// 48px at real size, that lands elsewhere.
const faultsOf = (page: Page, selector: string) =>
  page.evaluate((found) => {
    const all = [...document.querySelectorAll(found)];
    if (all.length === 0) {
      return [`nothing is ${found}`];
    }
    return all.flatMap((element) => {
      const r = element.getBoundingClientRect();
      const x = r.x + r.width / 2;
      const y = r.y + r.height / 2;
      const hit = [
        [0, 0],
        [-23.5, 0],
        [23.5, 0],
        [0, -23.5],
        [0, 23.5],
      ].every(([dx, dy]) => element.contains(document.elementFromPoint(x + dx!, y + dy!)));
      // Half a pixel for the rounding of a scaled screen.
      const inside =
        r.left >= -0.5 &&
        r.top >= -0.5 &&
        r.right <= innerWidth + 0.5 &&
        r.bottom <= innerHeight + 0.5;
      return hit && inside ? [] : [`${element.textContent}: ${JSON.stringify(r)}`];
    });
  }, selector);

// The controls of the card on top, and the card itself.
const cardFaults = async (page: Page) => {
  const top = await page.evaluate(() => {
    const dialogs = [...document.querySelectorAll("dialog[open]")];
    const r = dialogs.at(-1)!.getBoundingClientRect();
    return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
  });
  const controls = await faultsOf(
    page,
    "dialog[open]:last-of-type button, dialog[open]:last-of-type a",
  );
  return top ? controls : ["the card is off the screen", ...controls];
};

const titleFaults = async (page: Page) => {
  const covers = await page.evaluate(() => {
    const box = (found: string) => document.querySelector(found)!.getBoundingClientRect();
    const quiet = box(".title-signin");
    return [".title-play .lm-button", ".title-legal", ".lm-settings"].filter((found) => {
      const o = box(found);
      return (
        o.left < quiet.right && quiet.left < o.right && o.top < quiet.bottom && quiet.top < o.bottom
      );
    });
  });
  return [...covers, ...(await faultsOf(page, ".title button, .title-legal a"))];
};

// Every script that a browser asked for which holds the contract, found by a name that only it has.
const withContract = async (paths: ReadonlyArray<string>) => {
  const dist = new URL("../apps/web/dist-e2e", import.meta.url).pathname;
  const scripts = [...new Set(paths)].filter((path) => path.endsWith(".js") && path !== "/sw.js");
  const texts = await Promise.all(
    scripts.map(async (path) => [path, await readFile(dist + path, "utf8")] as const),
  );
  return texts.filter(([, text]) => text.includes("SignedOutError")).map(([path]) => path);
};

// With the service worker, which keeps the version that was opened.
test("after a deploy during an open game, Coba lagi of the card loads the new version", async ({
  page,
}) => {
  test.slow();
  const server = await deploy();
  await page.clock.install();
  await page.goto(server.url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  const worker = await (await page.request.get(`${server.url}sw.js`)).text();
  server.rename(/\/assets\/AccountCard-[\w-]{8}\.js/.exec(worker)![0]);
  await tap(page, "Masuk");
  await expect(says(page, STUCK)).toBeVisible();

  const reloaded = page.waitForEvent("load");
  await tap(page, "Coba lagi");
  await reloaded;
  await tap(page, "Masuk");
  await expect(says(page, ABOUT)).toBeVisible();
  server.close();
});

test("a guest who plays and opens the settings downloads none of the account", async ({
  page,
  context,
}) => {
  test.slow();
  const asked: Array<string> = [];
  // Chromium also tells what the service worker asks for.
  context.on("request", (request) => asked.push(new URL(request.url()).pathname));
  await page.clock.install();
  await page.goto("/");
  // The service worker has then kept every file that it keeps from the first visit.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await newPlayer(page, () => tap(page, "Lewati"));
  await expect(page.locator(".shift-hand")).toBeVisible();
  await serveCustomer(page);
  await page.reload();
  await tap(page, "Pengaturan");
  await expect(button(page, "Untuk orang tua")).toBeVisible();

  expect(asked.filter((path) => /^\/(api|auth)\//.test(path))).toEqual([]);
  expect(await withContract(asked)).toEqual([]);

  // The same check sees it once the card is asked for.
  await tap(page, "Untuk orang tua");
  await expect(card(page)).toBeVisible();
  await expect.poll(() => withContract(asked)).not.toEqual([]);
});
