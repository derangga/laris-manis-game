import { expect, test } from "bun:test";
import { isInAppBrowser } from "./in-app";

const ANDROID = "Mozilla/5.0 (Linux; Android 13; SM-A135F";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";

test("knows the browsers inside other apps", () => {
  for (const agent of [
    `${ANDROID}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36`,
    `${IPHONE} Mobile/15E148 Instagram 400.0.0`,
    `${IPHONE} Mobile/15E148 [FBAN/FBIOS;FBAV/500.0]`,
    `${IPHONE} Mobile/15E148 Safari Line/15.0.0`,
    // Threads and TikTok.
    `${IPHONE} Mobile/15E148 Barcelona 400.0.0`,
    `${IPHONE} Mobile/15E148 trill_420000 JsSdk/2.0`,
  ]) {
    expect([agent, isInAppBrowser(agent)]).toEqual([agent, true]);
  }
});

test("leaves Chrome, Safari and a game on the Home Screen alone", () => {
  for (const agent of [
    `${ANDROID}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36`,
    `${IPHONE} Version/18.0 Mobile/15E148 Safari/604.1`,
    `${IPHONE} Mobile/15E148`,
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  ]) {
    expect([agent, isInAppBrowser(agent)]).toEqual([agent, false]);
  }
});
