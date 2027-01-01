import { expect, test } from "bun:test";
import { takeResult } from "./open";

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
