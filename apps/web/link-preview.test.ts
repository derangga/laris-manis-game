import { expect, test } from "bun:test";
import { readFileSync, statSync } from "node:fs";
import { addressTags, DESCRIPTION } from "./link-preview";

const addresses = (origins?: string, path?: string) =>
  addressTags(origins, path).flatMap(({ attrs }) => attrs?.href ?? attrs?.content ?? []);

test("an https origin gives full addresses", () => {
  expect(addresses("https://example.com/")).toEqual([
    "https://example.com/",
    "https://example.com/",
    "https://example.com/link-preview.jpg",
    "https://example.com/link-preview.jpg",
  ]);
});

test("the game tells a search engine about itself", () => {
  const script = addressTags("https://example.com").at(-1);
  expect(script?.attrs?.type).toBe("application/ld+json");
  expect(script?.children).toContain(`"description":"${DESCRIPTION}"`);
  expect(readFileSync(new URL("index.html", import.meta.url), "utf8")).toContain(
    `content="${DESCRIPTION}"`,
  );
});

test("another page gets only its own address", () => {
  expect(addresses("https://example.com", "/privasi.html")).toEqual([
    "https://example.com/privasi",
  ]);
  expect(addresses("https://example.com", "/tentang.html")).toEqual([
    "https://example.com/tentang",
  ]);
  expect(addresses("https://example.com", "/ketentuan.html")).toEqual([
    "https://example.com/ketentuan",
  ]);
});

test("the first https origin of a list counts", () => {
  const [url] = addresses("http://localhost:5173, https://a.example,https://b.example");
  expect(url).toBe("https://a.example/");
});

test("without an https origin the tags are left out", () => {
  for (const origin of [undefined, "", "example.com", "/", "http://localhost:5173"]) {
    expect(addressTags(origin)).toEqual([]);
  }
});

test("the picture is small enough for a chat app to show it", () => {
  expect(statSync(new URL("public/link-preview.jpg", import.meta.url)).size).toBeLessThan(300_000);
});
