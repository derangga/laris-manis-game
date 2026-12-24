import { expect, test } from "bun:test";
import { addressTags } from "./link-preview";

test("an https origin gives full addresses", () => {
  expect(addressTags("https://example.com/").map((tag) => tag.attrs?.content)).toEqual([
    "https://example.com/",
    "https://example.com/link-preview.png",
    "https://example.com/link-preview.png",
  ]);
});

test("the first https origin of a list counts", () => {
  const [url] = addressTags("http://localhost:5173, https://a.example,https://b.example");
  expect(url?.attrs?.content).toBe("https://a.example/");
});

test("without an https origin the tags are left out", () => {
  for (const origin of [undefined, "", "example.com", "/", "http://localhost:5173"]) {
    expect(addressTags(origin)).toEqual([]);
  }
});
