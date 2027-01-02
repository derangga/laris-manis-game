import { expect, test } from "bun:test";
import { createWayBack, WAY_BACK_KEY } from "./way-back";

function tab() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

test("gives back where the parent left, once", () => {
  const storage = tab();
  const wayBack = createWayBack(() => storage);
  expect(wayBack.take()).toBeUndefined();
  for (const left of [
    { map: "6-1", settings: true, account: true },
    { map: "1-1", settings: true, account: false },
    { map: undefined, settings: false, account: true },
    { map: undefined, settings: false, account: false },
  ] as const) {
    wayBack.set(left);
    expect(wayBack.take()).toEqual(left);
    expect(wayBack.take()).toBeUndefined();
  }
});

test("an unknown stage leads to the title", () => {
  const storage = tab();
  storage.map.set(WAY_BACK_KEY, "9-1 settings");
  expect(createWayBack(() => storage).take()).toEqual({
    map: undefined,
    settings: true,
    account: false,
  });
});

test("a blocked storage keeps nothing, and nothing throws", () => {
  const blocked = createWayBack(() => {
    throw new Error("blocked");
  });
  blocked.set({ map: "1-1", settings: true, account: false });
  expect(blocked.take()).toBeUndefined();
});
