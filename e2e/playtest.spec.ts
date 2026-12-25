import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { endShift, serveCustomer, tapWhenReady } from "./play";

let errors: Array<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  await page.clock.install();
});

test.afterEach(() => {
  expect(errors).toEqual([]);
});

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tap = (page: Page, name: string) => tapWhenReady(page, button(page, name));
const label = (page: Page) => page.getByText("Uji coba", { exact: true });
const save = (page: Page) => button(page, "Simpan catatan");
const stored = (page: Page) =>
  page.evaluate(() => ({
    local: Object.fromEntries(Object.entries(localStorage)),
    session: Object.fromEntries(Object.entries(sessionStorage)),
  }));

// Two shifts of 1-1: a slip and too few served, then a pass with a slip too. Ends on the map.
async function twoShifts(page: Page) {
  await tap(page, "Main");
  await tap(page, "Lewati");
  await tap(page, "Tala");
  await tap(page, "Pilih Tala");
  await tap(page, "Warung 1-1, main berikutnya, belum ada bintang");
  await tap(page, "Mulai");
  // The clock starts when the guided customer has left.
  await serveCustomer(page, { slip: true });
  await endShift(page);
  await tap(page, "Coba lagi");
  await serveCustomer(page);
  await serveCustomer(page, { slip: true });
  await endShift(page);
  await tap(page, "Lanjut");
  await expect(button(page, "Warung 1-2, main berikutnya, belum ada bintang")).toBeVisible();
}

// Saves with `answer` typed into the browser's own question.
async function saveAs(page: Page, answer: string) {
  page.once("dialog", (dialog) => void dialog.accept(answer));
  await save(page).tap();
}

test("the tester saves a file that shows the first tries of each shift", async ({ page }) => {
  await page.goto("/?playtest=1&look=2d");
  await expect(label(page)).toBeVisible();
  await twoShifts(page);
  await expect(label(page)).toBeVisible();

  // A name saves nothing.
  let downloads = 0;
  page.on("download", () => downloads++);
  await page.clock.runFor(700);
  await saveAs(page, "Budi");

  const download = page.waitForEvent("download");
  await saveAs(page, "3");
  const file = await download;
  expect(file.suggestedFilename()).toBe("anak-3.csv");
  expect(downloads).toBe(1);

  const [header, ...lines] = (await readFile(await file.path(), "utf8")).trim().split("\n");
  const columns = header!.split(",");
  const rows = lines.map((line) =>
    Object.fromEntries(line.split(",").map((value, i) => [columns[i]!, value])),
  );
  const firstTries = (shift: string) =>
    rows
      .filter((row) => row.shift === shift && row.event === "answer" && row.try === "1")
      .map((row) => row.right);
  expect(firstTries("1")).toEqual(["0"]);
  expect(firstTries("2")).toEqual(["1", "0"]);
  expect(rows.filter((row) => row.event === "start")).toHaveLength(2);
  expect(rows.filter((row) => row.event === "end").map((row) => row.served)).toEqual(["1", "2"]);
  // Nothing about the child.
  expect(lines.join()).not.toMatch(/tala|bimo/i);
  expect(await stored(page)).not.toHaveProperty(["local", "larismanis.playtest"]);

  // It stays, and can be saved again.
  const again = page.waitForEvent("download");
  await saveAs(page, "3");
  expect(await readFile(await (await again).path(), "utf8")).toContain(lines.at(-1)!);
});

test("without the parameter there is no label and no button, and the save is the same", async ({
  page,
  context,
}) => {
  await page.goto("/?look=2d");
  await twoShifts(page);
  await expect(label(page)).toHaveCount(0);
  await expect(save(page)).toHaveCount(0);
  const plain = await stored(page);
  expect(plain.local["larismanis.save"]).toBeDefined();

  await page.evaluate(() => localStorage.clear());
  await page.goto("/?playtest=1&look=2d");
  await twoShifts(page);
  await expect(save(page)).toBeVisible();
  expect(await stored(page)).toEqual(plain);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
});
