import { expect, test } from "bun:test";
import { precache } from "./service-worker";
import { answerFor } from "./service-worker/answer";

const origin = "https://warung.test";
const files = new Set(["/", "/assets/index-abc.js", "/manifest.webmanifest"]);
const ask = (path: string, mode = "cors", method = "GET") =>
  answerFor({ url: new URL(path, origin).href, mode, method }, origin, files);

test("a cached file and the game page are answered", () => {
  expect(ask("/assets/index-abc.js")).toBe("/assets/index-abc.js");
  expect(ask("/", "navigate")).toBe("/");
  expect(ask("/?playtest=1", "navigate")).toBe("/");
  expect(ask("/index.html", "navigate")).toBe("/");
});

test("the server, other origins and other methods are left alone", () => {
  for (const path of ["/api/me", "/api", "/auth/google/start", "/ws", "/ws?room=ABC234"]) {
    for (const mode of ["cors", "navigate"]) {
      expect(ask(path, mode)).toBeUndefined();
    }
  }
  expect(ask("https://other.test/assets/index-abc.js")).toBeUndefined();
  expect(ask("/", "cors", "POST")).toBeUndefined();
  expect(ask("/assets/index-abc.js", "cors", "HEAD")).toBeUndefined();
});

test("another page is not the game", () => {
  for (const path of ["/privasi", "/gabung/ABC234", "/manifest.webmanifest"]) {
    expect(ask(path, "navigate")).toBeUndefined();
  }
  expect(ask("/assets/index-old.js")).toBeUndefined();
});

test("the list has what the game needs, and changes with the content", () => {
  const list = precache(
    [
      "index.html",
      "assets/a.js",
      "assets/a.js.map",
      ".vite/manifest.json",
      ".DS_Store",
      "fonts/OFL.txt",
      "fonts/a.woff2",
      "link-preview.png",
      "privasi.html",
    ].map((name) => [name, "x"]),
  );
  expect(list.map(([path]) => path)).toEqual(["/", "/assets/a.js", "/fonts/a.woff2"]);
  expect(precache([["index.html", "y"]])[0]![1]).not.toBe(list[0]![1]);
});
