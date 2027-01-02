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
    removeItem: (key: string) => void items.delete(key),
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
  for (const open of [
    blocked,
    () => ({ getItem: blocked, setItem: blocked, removeItem: blocked }),
  ]) {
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

  // Memory counts only for a save joined to the same profile.
  const joined = fake(stored({ profileId: "p", seen: ["market"] }));
  const stale = createSave(() => joined);
  joined.setItem(KEY, stored({ profileId: "p", seen: ["later"] }));
  stale.setPlayer("bimo");
  expect(read(createSave(() => joined)).data.seen).toEqual(["later", "market"]);
});

test("scenes that another instance cleared never come back from a guest's memory", () => {
  const storage = fake(stored());
  createSave(() => storage).seeScene("market");
  const stale = createSave(() => storage);
  const other = createSave(() => storage);
  const cloud = { profileId: "p", player: null, progress: {} };
  other.join(other.latest(), cloud);
  other.clearChild(cloud);
  stale.setSettings({ timer: false });
  expect(read(createSave(() => storage)).data.seen).toBeUndefined();
});

test("a choice waits for the account only after the join", () => {
  const guest = fake(stored());
  createSave(() => guest).setPlayer("tala");
  expect(read(createSave(() => guest)).data.playerToSend).toBeUndefined();

  const joined = fake(stored({ profileId: "p" }));
  createSave(() => joined).setPlayer("tala");
  expect(read(createSave(() => joined)).data).toMatchObject({ player: "tala", playerToSend: true });
  expect(read(createSave(() => fake(stored({ playerToSend: 1 })))).damaged).toBe(true);
});

test("the account hears of a passed shift and a choice, after they are written", () => {
  const storage = fake();
  const heard: Array<string> = [];
  const save = createSave(
    () => storage,
    {},
    () => void heard.push(storage.items.get(KEY) ?? ""),
  );
  save.finishShift("1-1", result(0));
  save.setSettings({ timer: false });
  save.seeScene("market");
  save.join(save.latest(), { profileId: "p", player: null, progress: {} });
  expect(heard).toEqual([]);
  save.finishShift("1-1", result(1));
  save.setPlayer("bimo");
  expect(heard).toHaveLength(2);
  expect(heard[1]).toContain('"player":"bimo"');
});

test("an answer of the account is added with merge, and never to a save cleared since", () => {
  const storage = fake(stored({ progress: { "1-1": { stars: 3, gold: true } } }));
  const save = createSave(() => storage);
  const asked = save.latest();
  const cloud = {
    profileId: "p",
    player: "tala",
    progress: { "1-1": { stars: 1, gold: false }, "1-2": { stars: 2, gold: false } },
  } as const;
  save.join(asked, cloud);
  expect(read(createSave(() => storage)).data).toEqual({
    ...fresh(),
    profileId: "p",
    player: "tala",
    progress: { "1-1": { stars: 3, gold: true }, "1-2": { stars: 2, gold: false } },
  });

  // Cleared by a sign-out while the answer was on its way.
  const joined = save.latest();
  storage.setItem(KEY, stored());
  save.join(joined, cloud);
  save.join(asked, cloud);
  expect(storage.items.get(KEY)).toBe(stored());
});

test("a save from before the count of clears loads as it is, and a bad count is damage", () => {
  const old = stored({ profileId: "p", player: "tala" });
  const storage = fake(old);
  expect(read(createSave(() => storage))).toEqual({
    data: { ...fresh(), profileId: "p", player: "tala" },
    cannotSave: false,
    damaged: false,
  });
  expect(storage.items.get(KEY)).toBe(old);
  for (const clears of [-1, 1.5, "1", null]) {
    expect(read(createSave(() => fake(stored({ clears })))).damaged).toBe(true);
  }
});

test("a save from before the count of PUTs loads as it is, and a bad count is damage", () => {
  const old = stored({ profileId: "p", clears: 1 });
  const storage = fake(old);
  expect(read(createSave(() => storage))).toEqual({
    data: { ...fresh(), profileId: "p", clears: 1 },
    cannotSave: false,
    damaged: false,
  });
  expect(storage.items.get(KEY)).toBe(old);
  for (const puts of [-1, 1.5, "1", null]) {
    expect(read(createSave(() => fake(stored({ puts })))).damaged).toBe(true);
  }
});

test("a PUT is counted until it is refused, through a take, until a clear", () => {
  const storage = fake(stored({ profileId: "p", puts: 2 }));
  const save = createSave(() => storage);
  const cloud = { profileId: "q", player: null, progress: {} };
  const data = () => read(createSave(() => storage)).data;
  save.countPut();
  expect(data().puts).toBe(3);
  save.replace(save.latest(), cloud);
  expect(data().puts).toBe(3);
  for (const puts of [2, 1, undefined, undefined]) {
    save.uncountPut();
    expect(data().puts).toBe(puts);
  }
  expect(storage.items.get(KEY)).not.toContain("puts");
  save.countPut();
  save.clearChild(cloud);
  expect(data()).toEqual({ ...fresh(), clears: 1 });
  save.join(save.latest(), cloud);
  save.countPut();
  save.clearDeleted("q");
  expect(data()).toEqual({ ...fresh(), clears: 2 });
});

test("each clear is counted, and neither Pakai akun nor a join taken back starts over", () => {
  const storage = fake(stored({ profileId: "p", clears: 2 }));
  const save = createSave(() => storage);
  const cloud = { profileId: "q", player: null, progress: {} };
  save.replace(save.latest(), cloud);
  save.unjoin("q");
  expect(read(createSave(() => storage)).data).toEqual({ ...fresh(), clears: 2 });
  save.join(save.latest(), cloud);
  save.clearChild(cloud);
  expect(read(createSave(() => storage)).data).toEqual({ ...fresh(), clears: 3 });
});

test("an answer asked before a clear is refused, also where the same stars are back", () => {
  const joined = { profileId: "p", progress: { "1-1": { stars: 2, gold: false } } } as const;
  const storage = fake(stored(joined));
  const save = createSave(() => storage);
  const asked = save.latest();
  storage.setItem(KEY, stored({ ...joined, clears: 1 }));
  save.join(asked, { ...joined, player: "tala" });
  expect(read(createSave(() => storage)).data).toEqual({ ...fresh(), ...joined, clears: 1 });
});

test("only a save that the account has all of is cleared, with the damaged copy", () => {
  const best = { "1-1": { stars: 2, gold: false } } as const;
  const text = stored({
    profileId: "p",
    player: "bimo",
    progress: best,
    failsInARow: { "1-2": 1 },
    settings: { timer: false, sound: false, music: true },
    seen: ["market"],
  });
  const cloud = { profileId: "p", player: "bimo", progress: best } as const;
  for (const refused of [
    { ...cloud, profileId: "q" },
    { ...cloud, progress: {} },
  ]) {
    const storage = fake(text);
    storage.items.set(BROKEN_KEY, "{");
    createSave(() => storage).clearChild(refused);
    expect(storage.items.get(KEY)).toBe(text);
    expect(storage.items.has(BROKEN_KEY)).toBe(true);
  }
  const waiting = fake(text.replace('"profileId":"p"', '"profileId":"p","playerToSend":true'));
  createSave(() => waiting).clearChild(cloud);
  expect(read(createSave(() => waiting)).data.profileId).toBe("p");

  const storage = fake(text);
  storage.items.set(BROKEN_KEY, "{");
  createSave(() => storage).clearChild(cloud);
  expect([...storage.items.keys()]).toEqual([KEY]);
  expect(JSON.parse(storage.items.get(KEY) ?? "")).toEqual({
    version: 1,
    ...fresh(),
    settings: { timer: false, sound: false, music: true },
    clears: 1,
  });
});

// Both ways: a copy of the game that is still open never undoes what the other one did.
test("after a clear or a join in another instance, only changes never written go on top", () => {
  const best = { stars: 2, gold: false } as const;
  const joined = { profileId: "p", player: "tala", progress: { "1-1": best }, seen: ["market"] };
  const storage = fake(stored(joined));
  const stale = createSave(() => storage);
  const guest = createSave(() => fake(stored(joined)));
  createSave(() => storage).clearChild({
    profileId: "p",
    player: "tala",
    progress: { "1-1": best },
  });
  stale.finishShift("1-2", result(1));
  expect(read(createSave(() => storage)).data).toEqual({
    ...fresh(),
    progress: { "1-2": { stars: 1, gold: false } },
    failsInARow: { "1-2": 0 },
    clears: 1,
  });
  expect(guest.latest().profileId).toBe("p");

  // A guest's instance, open since before the other one joined and cleared.
  const old = fake(stored({ progress: { "1-1": best } }));
  const before = createSave(() => old);
  old.setItem(KEY, stored());
  before.setSettings({ timer: false });
  expect(read(createSave(() => old)).data.progress).toEqual({});

  // And the other way round: it was a guest's, and is joined by now.
  const later = fake(stored({ progress: { "1-1": best } }));
  const early = createSave(() => later);
  later.setItem(KEY, stored({ profileId: "p", progress: { "1-2": best } }));
  early.setPlayer("bimo");
  expect(read(createSave(() => later)).data).toMatchObject({
    profileId: "p",
    player: "bimo",
    playerToSend: true,
    progress: { "1-2": best },
  });
});

test("a sign-out takes the damaged copy only with a save that it cleared", () => {
  const cloud = { profileId: "p", player: null, progress: {} };
  // A guest's save, never joined.
  const guest = fake(stored());
  guest.items.set(BROKEN_KEY, "{");
  createSave(() => guest).clearChild(cloud);
  expect(guest.items.has(BROKEN_KEY)).toBe(true);

  // Full storage: the joined save is still stored.
  const full = fake(stored({ profileId: "p" }));
  full.items.set(BROKEN_KEY, "{");
  full.full = true;
  createSave(() => full).clearChild(cloud);
  expect(full.items.has(BROKEN_KEY)).toBe(true);

  // Cleared by another instance, which took its own copy with it. A later one is not ours.
  const shared = fake(stored({ profileId: "p" }));
  const stale = createSave(() => shared);
  createSave(() => shared).clearChild(cloud);
  shared.items.set(BROKEN_KEY, "{");
  stale.clearChild(cloud);
  expect(shared.items.has(BROKEN_KEY)).toBe(true);
});

test("a guest's written stars stay when the storage is emptied, damaged or full meanwhile", () => {
  const spoils = [
    (storage: ReturnType<typeof fake>) => storage.removeItem(KEY),
    (storage: ReturnType<typeof fake>) => storage.items.set(KEY, "{"),
    (storage: ReturnType<typeof fake>) => (storage.full = true),
  ];
  for (const spoil of spoils) {
    const storage = fake();
    const save = createSave(() => storage);
    save.finishShift("1-1", result(2));
    spoil(storage);
    save.finishShift("1-2", result(1));
    storage.full = false;
    save.setPlayer("tala");
    expect(Object.keys(read(createSave(() => storage)).data.progress)).toEqual(["1-1", "1-2"]);
  }
});

test("replace takes the account's only over the save that was shown", () => {
  const one = { "1-2": { stars: 1, gold: false } } as const;
  const theirs = { profileId: "q", player: null, progress: one };
  const passed = { "1-1": { stars: 2, gold: false } } as const;
  const shown = { ...fresh(), progress: passed };

  // A star that another instance earned since, and a save that another joined meanwhile.
  const more = { ...passed, "1-3": { stars: 1, gold: false } };
  for (const since of [
    { progress: more },
    { progress: {} },
    { profileId: "p", progress: passed },
  ]) {
    const storage = fake(stored(since));
    storage.items.set(BROKEN_KEY, "{");
    const save = createSave(() => storage);
    const before = storage.items.get(KEY);
    save.replace(shown, theirs);
    expect(JSON.parse(storage.items.get(KEY)!)).toEqual(JSON.parse(before!));
    expect(storage.items.has(BROKEN_KEY)).toBe(true);
  }

  // Full storage: the old save is still stored, and so is its copy. The game goes on with the new one,
  // which the next write stores.
  const storage = fake(stored({ progress: passed }));
  storage.items.set(BROKEN_KEY, "{");
  const save = createSave(() => storage);
  storage.full = true;
  save.replace(shown, theirs);
  expect(read(save).data).toMatchObject(theirs);
  expect(storage.items.has(BROKEN_KEY)).toBe(true);
  storage.full = false;
  save.setSettings({ sound: false });
  expect(read(createSave(() => storage)).data).toMatchObject(theirs);
});

test("a deleted account takes its own save, whatever the account lacked, and no other", () => {
  const text = stored({
    profileId: "p",
    playerToSend: true,
    player: "bimo",
    progress: { "1-1": { stars: 2, gold: false } },
    settings: { timer: false, sound: false, music: true },
    seen: ["market"],
  });
  for (const kept of [text, stored({ progress: { "1-1": { stars: 2, gold: false } } })]) {
    const storage = fake(kept);
    storage.items.set(BROKEN_KEY, "{");
    createSave(() => storage).clearDeleted(kept === text ? "q" : "p");
    expect(storage.items.get(KEY)).toBe(kept);
    expect(storage.items.has(BROKEN_KEY)).toBe(true);
  }
  const storage = fake(text);
  storage.items.set(BROKEN_KEY, "{");
  createSave(() => storage).clearDeleted("p");
  expect([...storage.items.keys()]).toEqual([KEY]);
  expect(JSON.parse(storage.items.get(KEY) ?? "")).toEqual({
    version: 1,
    ...fresh(),
    settings: { timer: false, sound: false, music: true },
    clears: 1,
  });
});

test("a join is taken back from its own profile only, and keeps everything else", () => {
  const joined = { profileId: "p", playerToSend: true, player: "bimo", seen: ["market"] };
  const progress = { "1-1": { stars: 2, gold: false } } as const;
  const storage = fake(stored({ ...joined, progress }));
  const save = createSave(() => storage);
  save.unjoin("q");
  expect(save.latest()).toMatchObject({ profileId: "p", playerToSend: true });
  save.unjoin("p");
  expect(read(createSave(() => storage)).data).toEqual({
    ...fresh(),
    player: "bimo",
    progress,
    seen: ["market"],
  });
});
