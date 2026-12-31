import { expect, test } from "bun:test";
import type { Outcome, Stars } from "@laris/game/progress";
import { flush } from "solid-js";
import { fresh } from "./check";
import { BROKEN_KEY, createSave, keepData, KEY } from "./save";

function fake(stored?: string) {
  const items = new Map<string, string>(stored === undefined ? [] : [[KEY, stored]]);
  const storage = {
    items,
    full: false,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (storage.full) {
        throw new Error("QuotaExceededError");
      }
      items.set(key, value);
    },
  };
  return storage;
}

const result = (stars: Stars, gold = false): Outcome => ({
  served: 0,
  wrongFirstTries: 0,
  stars,
  gold,
});

function read(save: ReturnType<typeof createSave>) {
  flush();
  return save.state();
}

const stored = (over: Record<string, unknown> = {}) =>
  JSON.stringify({ version: 1, ...fresh(), ...over });

test("a normal save survives a reload", () => {
  const storage = fake();
  const save = createSave(() => storage);
  expect(storage.items.size).toBe(0);

  save.finishShift("1-1", result(0));
  save.finishShift("1-1", result(0));
  expect(read(save).data.failsInARow).toEqual({ "1-1": 2 });
  save.finishShift("1-1", result(2));
  save.setPlayer("tala");
  save.setSettings({ timer: false, sound: true, music: false });

  expect(JSON.parse(storage.items.get(KEY) ?? "")).toEqual({
    version: 1,
    player: "tala",
    progress: { "1-1": { stars: 2, gold: false } },
    failsInARow: { "1-1": 0 },
    settings: { timer: false, sound: true, music: false },
    profileId: null,
  });
  const before = storage.items.get(KEY);
  const again = createSave(() => storage);
  expect(read(again)).toEqual(read(save));
  expect(storage.items.get(KEY)).toBe(before);
});

test("a worse result never replaces a better one, in any order", () => {
  const results = [result(3, true), result(3), result(1), result(0)];
  const orders = (left: Array<Outcome>): Array<Array<Outcome>> =>
    left.length === 0
      ? [[]]
      : left.flatMap((first) =>
          orders(left.filter((other) => other !== first)).map((rest) => [first, ...rest]),
        );
  for (const order of orders(results)) {
    const storage = fake();
    const save = createSave(() => storage);
    for (const next of order) {
      save.finishShift("1-2", next);
    }
    expect(read(createSave(() => storage)).data.progress).toEqual({
      "1-2": { stars: 3, gold: true },
    });
  }
});

test("a second open instance never replaces a better result", () => {
  for (const [first, second] of [
    [result(3, true), result(1)],
    [result(1), result(3, true)],
  ] as const) {
    const storage = fake();
    const a = createSave(() => storage);
    const b = createSave(() => storage);
    b.finishShift("1-1", first);
    a.finishShift("1-1", second);
    const best = { "1-1": { stars: 3, gold: true } } as const;
    expect(read(a).data.progress).toEqual(best);
    expect(read(createSave(() => storage)).data.progress).toEqual(best);
  }
});

test("a second open instance keeps the child and the settings chosen in the other", () => {
  const storage = fake(stored({ player: "bimo" }));
  const a = createSave(() => storage);
  const b = createSave(() => storage);
  b.setPlayer("tala");
  b.setSettings({ timer: false, sound: false, music: false });
  a.finishShift("1-1", result(2));
  const both = {
    ...fresh(),
    player: "tala",
    progress: { "1-1": { stars: 2, gold: false } },
    failsInARow: { "1-1": 0 },
    settings: { timer: false, sound: false, music: false },
  } as const;
  expect(read(a).data).toEqual(both);
  expect(read(createSave(() => storage)).data).toEqual(both);

  b.setSettings({ music: true });
  a.setSettings({ sound: true });
  expect(read(createSave(() => storage)).data.settings).toEqual({
    timer: false,
    sound: true,
    music: true,
  });
});

test("each failed shift of two instances is counted once, whatever fails in between", () => {
  const faults = ["none", "read", "write"] as const;
  const orders = faults.flatMap((first) => faults.map((second) => [first, second]));
  for (const blockedAtStart of [false, true]) {
    for (const order of orders) {
      const storage = fake(stored());
      let blocked = blockedAtStart;
      const a = createSave(() => {
        if (blocked) {
          throw new Error("SecurityError");
        }
        return storage;
      });
      const b = createSave(() => storage);
      for (const fault of order) {
        blocked = fault === "read";
        storage.full = fault === "write";
        a.finishShift("1-1", result(0));
        a.latest();
        blocked = false;
        storage.full = false;
        b.finishShift("1-1", result(0));
      }
      a.setPlayer("bimo");
      a.setPlayer("bimo");
      expect(read(a).data.failsInARow).toEqual({ "1-1": 4 });
      expect(read(createSave(() => storage)).data.failsInARow).toEqual({ "1-1": 4 });
    }
  }
});

test("a save that could not be read at first is kept, with the changes on top", () => {
  const storage = fake(
    stored({
      player: "tala",
      progress: { "1-1": { stars: 3, gold: true } },
      failsInARow: { "1-2": 1, "1-3": 2 },
    }),
  );
  let blocked = true;
  const save = createSave(() => {
    if (blocked) {
      blocked = false;
      throw new Error("SecurityError");
    }
    return storage;
  });
  expect(read(save).cannotSave).toBe(true);

  save.finishShift("1-2", result(0));
  expect(read(save).cannotSave).toBe(false);
  expect(read(createSave(() => storage)).data).toEqual({
    ...fresh(),
    player: "tala",
    progress: { "1-1": { stars: 3, gold: true } },
    failsInARow: { "1-2": 2, "1-3": 2 },
  });
});

test("full storage keeps progress in memory until a write works", () => {
  const storage = fake();
  storage.full = true;
  const save = createSave(() => storage);
  save.finishShift("1-1", result(1));
  expect(read(save).cannotSave).toBe(true);
  expect(read(save).data.progress["1-1"]?.stars).toBe(1);

  storage.full = false;
  save.setPlayer("bimo");
  expect(read(save).cannotSave).toBe(false);
  expect(read(createSave(() => storage)).data.progress["1-1"]?.stars).toBe(1);
});

test("blocked storage does not stop the game", () => {
  const blocked = () => {
    throw new Error("SecurityError");
  };
  for (const open of [blocked, () => ({ getItem: blocked, setItem: blocked })]) {
    const save = createSave(open);
    expect(read(save).cannotSave).toBe(true);
    save.finishShift("1-1", result(3));
    expect(read(save).data.progress["1-1"]?.stars).toBe(3);
    expect(read(save).cannotSave).toBe(true);
  }
});

test("a damaged save is copied away and the game starts fresh", () => {
  const damaged = [
    "{",
    "null",
    "[]",
    stored({ version: 2 }),
    stored({ version: "1" }),
    stored({ version: 0 }),
    stored({ player: "budi" }),
    stored({ settings: { timer: 1, sound: true, music: true } }),
    stored({ progress: { "1-1": { stars: 7, gold: false } } }),
    stored({ progress: { "1-1": { stars: 2, gold: true } } }),
    stored({ failsInARow: { "1-1": -1 } }),
    stored({ progress: { "6-1": { stars: 7, gold: false } } }),
  ];
  for (const text of damaged) {
    const storage = fake(text);
    const save = createSave(() => storage);
    expect(read(save)).toEqual({ data: fresh(), cannotSave: false, damaged: true });
    expect(storage.items.get(BROKEN_KEY)).toBe(text);
  }
});

test("a damaged save is not overwritten before its copy is made", () => {
  const storage = fake("{");
  storage.full = true;
  const save = createSave(() => storage);
  expect(read(save)).toMatchObject({ cannotSave: true, damaged: true });
  save.setPlayer("tala");
  expect(storage.items.get(KEY)).toBe("{");

  storage.full = false;
  save.setPlayer("tala");
  expect(storage.items.get(BROKEN_KEY)).toBe("{");
  expect(read(createSave(() => storage)).data.player).toBe("tala");
});

test("a stage of a newer version is kept through a change in 1-1", () => {
  const later = { stars: 2, gold: false } as const;
  const storage = fake(stored({ progress: { "7-1": later }, failsInARow: { "7-2": 1 } }));
  createSave(() => storage).finishShift("1-1", result(1));
  expect(read(createSave(() => storage)).data).toMatchObject({
    progress: { "1-1": { stars: 1, gold: false }, "7-1": later },
    failsInARow: { "1-1": 0, "7-2": 1 },
  });
});

test("an open instance keeps what a newer one saved meanwhile", () => {
  const storage = fake(
    stored({ progress: { "7-1": { stars: 1, gold: false } }, failsInARow: { "7-2": 1 } }),
  );
  const old = createSave(() => storage);
  const best = { stars: 3, gold: true } as const;
  storage.items.set(
    KEY,
    stored({ progress: { "7-1": best }, failsInARow: { "7-2": 0, "7-3": 2 } }),
  );
  old.finishShift("1-1", result(0));
  expect(read(createSave(() => storage)).data).toMatchObject({
    progress: { "7-1": best },
    failsInARow: { "1-1": 1, "7-2": 0, "7-3": 2 },
  });
});

test("unknown keys are dropped", () => {
  const storage = fake(
    stored({
      extra: 1,
      progress: { "1-1": { stars: 1, gold: false, more: 2 }, boss: "?" },
      failsInARow: { boss: "?" },
    }),
  );
  expect(read(createSave(() => storage))).toEqual({
    data: { ...fresh(), progress: { "1-1": { stars: 1, gold: false } } },
    cannotSave: false,
    damaged: false,
  });
});

test("an old version is upgraded step by step", () => {
  const storage = fake(JSON.stringify({ version: 0, who: "tala" }));
  const save = createSave(() => storage, { 0: () => ({ ...fresh(), player: "tala" }) });
  expect(read(save)).toEqual({
    data: { ...fresh(), player: "tala" },
    cannotSave: false,
    damaged: false,
  });
});

test("asking to keep the data accepts a refusal or a missing function", () => {
  keepData(undefined);
  keepData({});
  keepData({ persist: () => Promise.resolve(false) });
  keepData({ persist: () => Promise.reject(new Error("no")) });
});

test("a save without seen scenes reads as before, and keeps the names it does not know", () => {
  const old = stored({ player: "tala", progress: { "1-1": { stars: 3, gold: true } } });
  const storage = fake(old);
  const save = createSave(() => storage);
  expect(read(save).data.seen).toBeUndefined();
  save.setPlayer("tala");
  expect(storage.items.get(KEY)).toBe(old);

  const newer = createSave(() => fake(stored({ seen: ["ending"] })));
  newer.seeScene("market");
  newer.seeScene("market");
  expect(read(newer).data.seen).toEqual(["ending", "market"]);
});

test("a list of seen scenes that is not one is damage", () => {
  for (const seen of ["market", [1], null]) {
    const save = createSave(() => fake(stored({ seen })));
    expect(read(save).damaged).toBe(true);
  }
});

test("a second open instance sees a scene as seen, and never takes it back", () => {
  const storage = fake(stored({ player: "tala" }));
  const a = createSave(() => storage);
  const b = createSave(() => storage);
  a.seeScene("market");
  expect(b.latest().seen).toEqual(["market"]);

  const c = createSave(() => fake(stored()));
  expect(c.latest().seen).toBeUndefined();

  const stale = createSave(() => storage);
  storage.setItem(KEY, stored({ seen: ["later"] }));
  stale.setPlayer("bimo");
  expect(read(createSave(() => storage)).data.seen).toEqual(["later", "market"]);
});
