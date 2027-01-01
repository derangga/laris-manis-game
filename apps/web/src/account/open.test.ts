import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { askWhose, questionWaits, sawQuestion, takeResult } from "./open";

function page(href: string) {
  const replaced: Array<[string, string]> = [];
  return {
    replaced,
    location: { href },
    history: {
      state: "kept",
      replaceState: (state: string, _title: string, url?: string | URL | null) =>
        void replaced.push([state, String(url)]),
    },
  };
}

test("takes the result of Google's sign-in out of the address", () => {
  for (const result of ["ok", "batal", "coba-lagi", "akun-lain"] as const) {
    const back = page(`https://game.test/?masuk=${result}`);
    expect(takeResult(back)).toBe(result);
    expect(back.replaced).toEqual([["kept", "https://game.test/"]]);
  }
  const more = page("https://game.test/?a=1&masuk=ok#x");
  expect(takeResult(more)).toBe("ok");
  expect(more.replaced).toEqual([["kept", "https://game.test/?a=1#x"]]);
});

test("leaves an unknown value, and an address without one", () => {
  for (const search of ["", "?masuk=", "?masuk=lain", "?masuk=toString"]) {
    const back = page(`https://game.test/${search}`);
    expect(takeResult(back)).toBeUndefined();
    expect(back.replaced).toEqual([]);
  }
});

test("a card comes by itself while a question waits, and not again once one has shown it", () => {
  const waits = () => {
    flush();
    return questionWaits();
  };
  askWhose(true);
  expect(waits()).toBe(true);
  // Gone before anyone saw it, so a later one may still come.
  askWhose(false);
  expect(waits()).toBe(false);
  askWhose(true);
  expect(waits()).toBe(true);
  sawQuestion();
  expect(waits()).toBe(false);
  askWhose(true);
  expect(waits()).toBe(false);
});
