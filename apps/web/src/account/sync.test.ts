// The save and the account together (system design, section 5). The real save, mark and account, and a
// fake Worker whose answers the test releases one by one.
import { merge, raises } from "@laris/game/progress";
import type { Best, Progress } from "@laris/game/progress";
import { createRandom } from "@laris/game/random";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { ProfileId } from "@laris/protocol/ids";
import { describe, expect, test } from "bun:test";
import * as Schema from "effect/Schema";
import { flush } from "solid-js";
import { fresh, parse } from "../save/check";
import type { Player, SaveData } from "../save/check";
import { BROKEN_KEY, createSave, KEY } from "../save/save";
import { createAccount } from "./account";
import type { AccountApi, MeAnswer, SaveAnswer, Sent, Trouble } from "./client";
import { ACCOUNT_KEY, createMark } from "./mark";

type Parent = "A" | "B";
// "lost": the Worker has done it, and the answer does not arrive in time.
type Mode = "ok" | "lost" | Trouble;

const uuid = (end: string) =>
  Schema.decodeSync(ProfileId)(`7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b1${end}`);
const IDS = { A: uuid("a"), B: uuid("b") };
const ownerOf = (id: string): Parent => (id === IDS.A ? "A" : "B");
const STAGE_IDS = Object.keys(STAGES) as Array<StageId>;
const STAR: Best = { stars: 2, gold: false };
const outcome = { served: 5, wrongFirstTries: 2, stars: 2, gold: false } as const;
const settle = () =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });
const resultsOf = (progress: Progress) =>
  Object.entries(progress).map(([stageId, best]) => ({ stageId: stageId as StageId, ...best! }));
const count = (progress: Progress) => Object.keys(progress).length;

type Start = {
  // The save on the device. Null is no save yet.
  readonly save?: Partial<SaveData> | null;
  readonly account?: Progress;
  readonly choice?: Player | null;
  readonly signedIn?: Parent | undefined;
  readonly consentNeeded?: boolean;
};

function world({
  save: saved = {},
  account = {},
  choice = null,
  signedIn = "A",
  consentNeeded = false,
}: Start = {}) {
  const accounts = {
    A: { player: choice, results: account },
    B: { player: null as Player | null, results: {} as Progress },
  };
  const sessions = new Map<string, Parent>();
  let tokens = 0;
  // The browser's cookie, which every tab shares.
  let cookie = "";
  // A sign-out cleared the save, and nobody has signed in since.
  let cleared = false;
  const signIn = (parent: Parent) => {
    cleared = false;
    cookie = `s${++tokens}`;
    sessions.set(cookie, parent);
  };
  const session = () => sessions.get(cookie);
  // Whose stars these are, once a joined save or an account has held them.
  const origin = new Map<string, Parent>();
  // Not a stage that the device's guest passed too.
  for (const stage of Object.keys(account).filter((id) => !(id in (saved?.progress ?? {})))) {
    origin.set(stage, "A");
  }
  const broken: Array<string> = [];
  const items = new Map<string, string>();
  const read = (text = items.get(KEY)) => (text === undefined ? fresh() : parse(text, {}));
  // Every write of the save is checked, not only the state after a step.
  const checkWrite = (before: SaveData, after: SaveData) => {
    cleared ||= before.profileId !== null && after.profileId === null;
    if (cleared && after.profileId !== null) {
      broken.push("a cleared save came back");
    }
    if (count(raises(before.progress, after.progress)) > 0) {
      const cleared = before.profileId !== null && after.profileId === null;
      const missing = cleared
        ? raises(before.progress, accounts[ownerOf(before.profileId)].results)
        : raises(before.progress, after.progress);
      if (count(missing) > 0) {
        broken.push(`lost from the device: ${Object.keys(missing).join()}`);
      }
    }
    for (const stage of Object.keys(after.progress)) {
      const owner = origin.get(stage);
      const now = after.profileId === null ? undefined : ownerOf(after.profileId);
      if (owner && owner !== now) {
        broken.push(`${stage} of ${owner} in the save of ${now ?? "a guest"}`);
      }
      if (now) {
        origin.set(stage, now);
      }
    }
  };
  const storage = {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (key === KEY) {
        checkWrite(read(), read(value));
      }
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
  if (saved) {
    storage.setItem(KEY, JSON.stringify({ version: 1, ...fresh(), ...saved }));
  }
  if (signedIn) {
    signIn(signedIn);
    items.set(ACCOUNT_KEY, "1");
  }

  // `handle`: the Worker does it now, if it has not yet, and the answer stays on its way.
  const pending: Array<{ name: string; handle: () => boolean; release: (mode: Mode) => void }> = [];
  const log: Array<string> = [];
  const sentBodies: Array<Sent> = [];
  const state = { online: true, consentNeeded };

  function openTab() {
    const tab = { dead: false };
    // What this tab last heard of each account.
    const told = new Map<ProfileId, Progress>();
    // `serve` is what the Worker does, with the session that the request brought.
    const request = <T>(
      name: string,
      serve: (parent: Parent | undefined) => T,
      no: (t: Trouble) => T,
    ) => {
      const token = cookie;
      log.push(name);
      return new Promise<T>((resolve) => {
        let done: { value: T } | undefined;
        const handle = () => {
          const first = !done;
          done ??= { value: serve(sessions.get(token)) };
          return first;
        };
        pending.push({
          name,
          handle,
          release(mode) {
            if (mode === "ok" || mode === "lost") {
              handle();
            }
            // A page that is gone hears nothing.
            if (!tab.dead) {
              resolve(mode === "ok" ? done!.value : no(mode === "lost" ? "offline" : mode));
            }
          },
        });
      });
    };
    const api: AccountApi = {
      me: () =>
        request<MeAnswer>(
          "me",
          (parent) => {
            if (!parent) {
              return { show: "signedOut" } as const;
            }
            const { player, results } = accounts[parent];
            return {
              show: "signedIn",
              account: {
                email: `${parent}@dev.test`,
                consentNeeded: state.consentNeeded,
                profile: { id: IDS[parent], player, results: resultsOf(results) },
              },
            } as const;
          },
          (show) => ({ show }),
        ).then((answer) => {
          if (answer.show === "signedIn" && answer.account.profile) {
            const { id, results } = answer.account.profile;
            told.set(
              id,
              Object.fromEntries(results.map(({ stageId, ...best }) => [stageId, best])),
            );
          }
          return answer;
        }),
      save: (id, sent) => {
        const device = read();
        if (device.profileId !== id) {
          broken.push("sent to a profile that the save is not joined to");
        }
        for (const { stageId } of sent.results) {
          const owner = origin.get(stageId);
          if (owner && owner !== ownerOf(id)) {
            broken.push(`${stageId} of ${owner} sent to ${ownerOf(id)}`);
          }
        }
        sentBodies.push(sent);
        return request<SaveAnswer>(
          "save",
          (parent) => {
            if (!parent) {
              return { show: "signedOut" } as const;
            }
            if (IDS[parent] !== id) {
              return { show: "notYours" } as const;
            }
            if (state.consentNeeded) {
              return { show: "noConsent" } as const;
            }
            const mine = accounts[parent];
            const got: Progress = Object.fromEntries(
              sent.results.map(({ stageId, ...best }) => [stageId, best]),
            );
            mine.results = merge(mine.results, got);
            mine.player = sent.player ?? mine.player;
            // Whether the answer arrives or not.
            for (const stage of Object.keys(got)) {
              origin.set(stage, parent);
            }
            return {
              show: "saved",
              cloud: { player: mine.player, results: resultsOf(mine.results) },
            } as const;
          },
          (show) => ({ show }),
        ).then((answer) => {
          if (answer.show === "saved") {
            told.set(
              id,
              Object.fromEntries(
                answer.cloud.results.map(({ stageId, ...best }) => [stageId, best]),
              ),
            );
          }
          return answer;
        });
      },
      signOut: () =>
        request(
          "signOut",
          () => void sessions.delete(cookie),
          (trouble): Trouble | undefined => trouble,
        ),
      agree: () => Promise.resolve({ show: "unavailable" }),
      decline: () => Promise.resolve(undefined),
    };
    const mine = {
      ...storage,
      setItem(key: string, value: string) {
        if (key === KEY) {
          const before = read();
          const joins = before.profileId === null ? read(value).profileId : null;
          if (
            joins &&
            count(before.progress) > 0 &&
            count(told.get(joins as ProfileId) ?? {}) > 0
          ) {
            broken.push("a guest's stars joined to an account with stars");
          }
        }
        storage.setItem(key, value);
      },
    };
    const mark = createMark(() => mine);
    const save = createSave(
      () => mine,
      {},
      // As accountChanged() does, without the import().
      ({ profileId }) => {
        if (profileId !== null || mark.has()) {
          void account.sync();
        }
      },
    );
    const account = createAccount(api, {
      mark,
      save,
      online: () => state.online,
      leave: () => {},
    });
    const start = () => {
      if (save.latest().profileId !== null || mark.has()) {
        void account.sync();
      }
    };
    return Object.assign(tab, { save, mark, account, start });
  }

  let tab = openTab();
  // Open since before, so that what it holds in memory gets old.
  const other = openTab();
  let next = 0;
  const reload = () => {
    tab.dead = true;
    tab = openTab();
  };
  // A stage of its own for each new star, so that the checks can tell whose it is.
  const taken = { ...account, ...saved?.progress };
  const newStage = () => STAGE_IDS.filter((stage) => !(stage in taken))[next++];
  const shift = (on: typeof other) => {
    const stage = newStage();
    if (stage) {
      on.save.finishShift(stage, outcome);
    }
  };
  const choose = (on: typeof other) =>
    on.save.setPlayer(on.save.latest().player === "bimo" ? "tala" : "bimo");
  // Back from Google with a session. Another parent than the one signed in changes nothing.
  const google = (parent: Parent) => {
    if (session() && session() !== parent) {
      return;
    }
    signIn(parent);
    items.set(ACCOUNT_KEY, "1");
    reload();
    void tab.account.look("ok");
  };
  const release = (mode: Mode, at = 0) => pending.splice(at, 1)[0]?.release(mode);
  const events = {
    shift: () => shift(tab),
    otherShift: () => shift(other),
    choose: () => choose(tab),
    ok: () => release("ok"),
    lost: () => release("lost"),
    offline: () => release("offline"),
    unavailable: () => release("unavailable"),
    // The last one asked, so that answers also come out of order.
    late: () => release("ok", pending.length - 1),
    online: () => void tab.account.sync(),
    card: () => void tab.account.look(),
    // The oldest request that the Worker has not handled yet, without its answer.
    served: () => {
      for (const request of pending) {
        if (request.handle()) {
          break;
        }
      }
    },
    reload: () => {
      reload();
      tab.start();
    },
    out: () => void tab.account.signOut(),
    otherOut: () => void other.account.signOut(),
    inA: () => google("A"),
    inB: () => google("B"),
    // A star from another phone.
    elsewhere: () => {
      const stage = newStage();
      if (stage) {
        origin.set(stage, "A");
        accounts.A.results = merge(accounts.A.results, { [stage]: STAR });
      }
    },
  };

  const check = () => {
    const device = read();
    if (device.profileId === null) {
      for (const stage of Object.keys(device.progress)) {
        const owner = origin.get(stage);
        if (owner) {
          broken.push(`${stage} of ${owner} stays in a guest's save`);
        }
      }
    }
    expect(broken).toEqual([]);
  };
  const step = async (event: keyof typeof events) => {
    const before = { ...accounts };
    const had = { A: before.A.results, B: before.B.results };
    events[event]();
    await settle();
    for (const parent of ["A", "B"] as const) {
      if (count(raises(had[parent], accounts[parent].results)) > 0) {
        broken.push(`lowered in the account of ${parent}`);
      }
    }
    check();
  };
  // Everything is answered, and then one more trigger: nothing may be left behind.
  const drain = async () => {
    for (let round = 0; round < 2; round++) {
      for (let answers = 0; pending.length > 0; answers++) {
        expect(answers).toBeLessThan(40);
        release("ok");
        await settle();
      }
      tab.start();
      await settle();
    }
    while (pending.length > 0) {
      release("ok");
      await settle();
    }
    check();
    const device = read();
    const parent = session();
    if (parent && items.has(ACCOUNT_KEY) && !state.consentNeeded) {
      const held =
        device.profileId === null &&
        count(device.progress) > 0 &&
        count(accounts[parent].results) > 0;
      if (!held && (device.profileId === null || device.profileId === IDS[parent])) {
        expect(device.profileId).toBe(IDS[parent]);
        expect(raises(device.progress, accounts[parent].results)).toEqual({});
        expect(device.playerToSend).toBeUndefined();
        const theirs = accounts[parent].player;
        if (device.player && theirs) {
          expect(device.player).toBe(theirs);
        }
      }
    }
  };

  return {
    accounts,
    storage,
    state,
    pending,
    log,
    sent: sentBodies,
    // The Worker forgets the session, or the browser's cookie is another parent's by now.
    expire: () => sessions.clear(),
    signIn,
    device: () => read(),
    tab: () => tab,
    other,
    step,
    drain,
    check,
    release: async (mode: Mode = "ok", at = 0) => {
      release(mode, at);
      await settle();
    },
  };
}

const EVENTS = [
  "shift",
  "otherShift",
  "choose",
  "ok",
  "lost",
  "offline",
  "unavailable",
  "late",
  "online",
  "card",
  "served",
  "reload",
  "out",
  "otherOut",
  "inA",
  "inB",
  "elsewhere",
] as const;

const one: Progress = { "1-1": STAR };
const STARTS: Record<string, Start> = {
  joined: { save: { profileId: IDS.A, progress: one }, account: one },
  "joined, with a star to send": { save: { profileId: IDS.A, progress: one } },
  guest: { save: { progress: one } },
  "guest, stars on both sides": { save: { progress: one }, account: { "1-2": STAR } },
  "guest without stars": { account: one, choice: "tala" },
};

describe("no star is lost, lowered or sent to another profile", () => {
  for (const [name, start] of Object.entries(STARTS)) {
    test(`${name}: every order of two and of three events`, async () => {
      for (const first of EVENTS) {
        for (const second of EVENTS) {
          for (const third of [undefined, ...EVENTS]) {
            const it = world(start);
            it.tab().start();
            await settle();
            const order = [first, second, ...(third ? [third] : [])];
            try {
              for (const event of order) {
                await it.step(event);
              }
              await it.drain();
            } catch (error) {
              throw new Error(`${name}: ${order.join(" ")}\n${String(error)}`, { cause: error });
            }
          }
        }
      }
    }, 60_000);
  }

  test("random runs of 40 events, seeds 1 to 1500", async () => {
    // The answers more often, so that a run gets somewhere.
    const pool = [...EVENTS, "ok", "ok", "ok", "ok", "ok", "late", "shift", "out", "inA"] as const;
    const starts = Object.values(STARTS);
    for (let seed = 1; seed <= 1500; seed++) {
      const draw = createRandom(seed, 0);
      const it = world(starts[seed % starts.length]);
      it.tab().start();
      await settle();
      const order: Array<string> = [];
      try {
        for (let i = 0; i < 40; i++) {
          const event = pool[draw([0, pool.length - 1])]!;
          order.push(event);
          await it.step(event);
        }
        await it.drain();
      } catch (error) {
        throw new Error(`seed ${seed}: ${order.join(" ")}\n${String(error)}`, { cause: error });
      }
    }
  }, 60_000);
});

describe("sending", () => {
  // A joined save with everything in the account, after the start of the game.
  const joined = async (start: Start = {}) => {
    const it = world({ save: { profileId: IDS.A, progress: one }, account: one, ...start });
    it.tab().start();
    await settle();
    await it.release();
    return it;
  };

  test("nothing to send is no request", async () => {
    const it = await joined();
    it.tab().save.finishShift("1-1", outcome);
    await it.tab().account.sync();
    expect(it.log).toEqual(["me"]);
  });

  test("a star earned while the request is on its way stays, and is sent next", async () => {
    const it = await joined();
    const { save } = it.tab();
    save.finishShift("1-2", outcome);
    await settle();
    save.finishShift("1-3", outcome);
    save.finishShift("1-4", outcome);
    await settle();
    // One at a time.
    expect(it.log).toEqual(["me", "save"]);
    await it.release();
    expect(Object.keys(it.device().progress)).toEqual(["1-1", "1-2", "1-3", "1-4"]);
    // One more, for all that came meanwhile, and only what the account does not have.
    expect(it.log).toEqual(["me", "save", "save"]);
    expect(it.sent[1]!.results.map(({ stageId }) => stageId)).toEqual(["1-3", "1-4"]);
    await it.release();
    expect(it.log).toEqual(["me", "save", "save"]);
    expect(Object.keys(it.accounts.A.results)).toEqual(["1-1", "1-2", "1-3", "1-4"]);
  });

  test("an error keeps the save, and only the next trigger tries again", async () => {
    for (const mode of ["offline", "unavailable", "lost"] as const) {
      const it = await joined();
      it.tab().save.finishShift("1-2", outcome);
      await settle();
      await it.release(mode);
      expect(it.device().progress["1-2"]).toEqual(STAR);
      expect(it.pending).toEqual([]);
      void it.tab().account.sync();
      await settle();
      await it.release();
      expect(it.accounts.A.results["1-2"]).toEqual(STAR);
      expect(it.device().progress["1-2"]).toEqual(STAR);
    }
  });

  test("without internet nothing is asked, and it goes when the internet returns", async () => {
    const it = await joined();
    it.state.online = false;
    it.tab().save.finishShift("1-2", outcome);
    await settle();
    expect(it.log).toEqual(["me"]);
    it.state.online = true;
    void it.tab().account.sync();
    await settle();
    await it.release();
    expect(it.accounts.A.results["1-2"]).toEqual(STAR);
  });

  test("the choice: sent only when it was made here, and else the account's is taken", async () => {
    const taken = await joined({
      save: { profileId: IDS.A, progress: one, player: "bimo" },
      choice: "tala",
    });
    expect(taken.device().player).toBe("tala");
    expect(taken.log).toEqual(["me"]);

    const it = await joined({ save: { profileId: IDS.A, progress: one, player: "bimo" } });
    it.tab().save.setPlayer("tala");
    await settle();
    expect(it.device().playerToSend).toBe(true);
    expect(it.sent).toEqual([{ results: [], player: "tala" }]);
    // Changed again before the answer: the newer one stays, and goes next.
    it.tab().save.setPlayer("bimo");
    await settle();
    await it.release();
    expect(it.device()).toMatchObject({ player: "bimo", playerToSend: true });
    await it.release();
    expect(it.sent[1]).toEqual({ results: [], player: "bimo" });
    expect(it.accounts.A.player).toBe("bimo");
    expect(it.device()).toMatchObject({ player: "bimo" });
    expect(it.device().playerToSend).toBeUndefined();
  });

  test("an old answer never takes back a choice that another tab got since", async () => {
    const it = await joined({
      save: { profileId: IDS.A, progress: one, player: "bimo" },
      choice: "bimo",
    });
    // The other tab chose, sent it, and wrote the account's answer.
    it.storage.setItem(
      KEY,
      JSON.stringify({ version: 1, ...fresh(), profileId: IDS.A, player: "tala", progress: one }),
    );
    await it.tab().account.sync();
    expect(it.device().player).toBe("tala");
  });

  test("a guest's choice is sent at the join", async () => {
    const it = world({ save: { player: "bimo" }, account: one, choice: "tala" });
    it.tab().start();
    await settle();
    await it.release();
    await it.release();
    expect(it.sent).toEqual([{ results: [], player: "bimo" }]);
    expect(it.device()).toMatchObject({ profileId: IDS.A, player: "bimo", progress: one });
  });

  test("stars on both sides, or another account: neither side changes", async () => {
    for (const save of [
      { progress: one },
      { progress: one, profileId: IDS.B },
      { profileId: IDS.B },
    ]) {
      const it = world({ save, account: { "1-2": STAR } });
      const before = it.storage.items.get(KEY);
      await it.drain();
      expect(it.storage.items.get(KEY)).toBe(before);
      expect(it.accounts.A.results).toEqual({ "1-2": STAR });
      expect(it.log).not.toContain("save");
    }
  });

  test("the same with stars that the account has too: they are not better, and stay", async () => {
    const it = world({ save: { progress: one }, account: one });
    const before = it.storage.items.get(KEY);
    await it.drain();
    expect(it.storage.items.get(KEY)).toBe(before);
  });

  test("without the consent nothing is sent", async () => {
    const it = world({ save: { progress: one }, consentNeeded: true });
    await it.drain();
    expect(it.device().profileId).toBeNull();
    expect(it.log).not.toContain("save");
  });

  test("a lost answer to the first PUT never gives one parent's stars to the next", async () => {
    const it = world({ save: { progress: one, player: "tala" } });
    it.tab().start();
    await settle();
    await it.release();
    await it.release("lost");
    // Joined before the request, so the next parent is not given a guest's stars.
    expect(it.device()).toMatchObject({ profileId: IDS.A, progress: one, playerToSend: true });
    it.tab().save.finishShift("1-2", outcome);
    await settle();
    await it.release();
    const leaving = it.tab().account.signOut();
    await settle();
    await it.release();
    await leaving;
    expect(it.device()).toEqual(fresh());
    await it.step("inB");
    await it.drain();
    expect(it.accounts.B).toEqual({ player: null, results: {} });
    expect(Object.keys(it.accounts.A.results)).toEqual(["1-1", "1-2"]);
  });

  test("the same without Keluar: the next parent is asked, and gets nothing", async () => {
    const it = world({ save: { progress: one } });
    it.tab().start();
    await settle();
    await it.release();
    await it.release("lost");
    it.expire();
    await it.step("inB");
    await it.drain();
    expect(it.accounts.B.results).toEqual({});
    expect(it.device()).toMatchObject({ profileId: IDS.A, progress: one });
  });

  test("a sign-out in another tab during the first PUT clears only what the account has", async () => {
    for (const served of ["before the sign-out", "after it"] as const) {
      const it = world({ save: { progress: one } });
      it.tab().start();
      await settle();
      await it.release();
      if (served === "before the sign-out") {
        it.pending[0]!.handle();
      }
      const leaving = it.other.account.signOut();
      await settle();
      // The other tab's question, its own PUT and the sign-out, all before the first answer.
      await it.release("ok", 1);
      await it.release("ok", 1);
      await it.release("ok", 1);
      await leaving;
      expect(it.accounts.A.results).toEqual(one);
      expect(it.device()).toEqual(fresh());
      await it.release();
      // Never back, and not as a guest's.
      expect(it.device()).toEqual(fresh());
      it.check();
    }

    // The other tab cannot send: the parent stays signed in, and the save stays joined.
    const it = world({ save: { progress: one } });
    it.tab().start();
    await settle();
    await it.release();
    const leaving = it.other.account.signOut();
    await settle();
    await it.release("ok", 1);
    await it.release("offline", 1);
    expect(await leaving).toBe("offline");
    await it.release();
    expect(it.device()).toMatchObject({ profileId: IDS.A, progress: one });
    expect(it.storage.items.has(ACCOUNT_KEY)).toBe(true);
  });

  test("an /api/me asked before a PUT was answered takes no choice back", async () => {
    const it = await joined({
      save: { profileId: IDS.A, progress: one, player: "bimo" },
      choice: "bimo",
    });
    it.tab().save.setPlayer("tala");
    await settle();
    void it.tab().account.look();
    await settle();
    // The card's question is served first, and answered last.
    it.pending[1]!.handle();
    await it.release();
    await it.release();
    expect(it.pending).toEqual([]);
    expect(it.device().player).toBe("tala");
    expect(it.device().playerToSend).toBeUndefined();
    expect(it.accounts.A.player).toBe("tala");
  });

  test("an older /api/me of another parent still counts: nothing more goes to the first", async () => {
    const it = await joined();
    it.tab().save.finishShift("1-2", outcome);
    await settle();
    it.pending[0]!.handle();
    // Another tab signed in as B, and the card asks before the answer for A is back.
    it.signIn("B");
    void it.tab().account.look();
    await settle();
    await it.release();
    await it.release();
    it.tab().save.finishShift("1-3", outcome);
    await settle();
    await it.drain();
    expect(it.log.filter((name) => name === "save")).toHaveLength(1);
    expect(it.accounts.B.results).toEqual({});
  });

  test("stars of a save that another tab just joined to another parent are not sent", async () => {
    const it = world({ save: { progress: one } });
    it.tab().start();
    await settle();
    const { items } = it.storage;
    const get = items.get.bind(items);
    const theirs = JSON.stringify({ version: 1, ...fresh(), profileId: IDS.B, progress: one });
    let reads = 0;
    // Between the read of the pass and its own write of the join.
    items.get = (key) => {
      if (key === KEY && ++reads === 2) {
        items.set(KEY, theirs);
      }
      return get(key);
    };
    await it.release();
    expect(it.device().profileId).toBe(IDS.B);
    expect(it.log).toEqual(["me"]);
    it.check();
  });

  test("an /api/me that another tab's sign-out overtook brings nothing back", async () => {
    const it = await joined();
    void it.tab().account.look();
    await settle();
    // The Worker answers before the sign-out, and the answer arrives after it.
    it.pending[0]!.handle();
    const leaving = it.other.account.signOut();
    await settle();
    await it.release("ok", 1);
    await it.release("ok", 1);
    await leaving;
    expect(it.device()).toEqual(fresh());
    await it.release();
    expect(it.device()).toEqual(fresh());
    expect(it.storage.items.has(ACCOUNT_KEY)).toBe(false);
    flush();
    expect(it.tab().account.view()).toEqual({ show: "signedOut" });
    it.check();
  });

  test("back from Google without the mark, the answer counts", async () => {
    const it = world({ save: { progress: one } });
    it.storage.items.delete(ACCOUNT_KEY);
    void it.tab().account.look("ok");
    await settle();
    await it.release();
    await it.release();
    expect(it.device().profileId).toBe(IDS.A);
    expect(it.accounts.A.results).toEqual(one);
    expect(it.storage.items.has(ACCOUNT_KEY)).toBe(true);
  });

  test("NotYourProfile keeps the save, and nothing more is sent in this visit", async () => {
    const it = await joined();
    // Deleted, or the session is another parent's by now.
    it.signIn("B");
    it.tab().save.finishShift("1-2", outcome);
    await settle();
    await it.release();
    it.tab().save.finishShift("1-3", outcome);
    await settle();
    expect(it.log).toEqual(["me", "save"]);
    expect(it.device().profileId).toBe(IDS.A);
    expect(Object.keys(it.device().progress)).toEqual(["1-1", "1-2", "1-3"]);
    expect(it.accounts.B.results).toEqual({});
  });

  test("no session keeps the save, and shows the parent as one who has to sign in again", async () => {
    const it = await joined();
    it.expire();
    it.tab().save.finishShift("1-2", outcome);
    await settle();
    await it.release();
    flush();
    expect(it.tab().account.view()).toEqual({ show: "ended" });
    expect(it.device().progress["1-2"]).toEqual(STAR);
    expect(it.device().profileId).toBe(IDS.A);
    expect(it.storage.items.has(ACCOUNT_KEY)).toBe(true);
  });
});

describe("Keluar", () => {
  const SAVE: Partial<SaveData> = {
    profileId: IDS.A,
    player: "tala",
    progress: one,
    failsInARow: { "1-2": 2 },
    seen: ["market"],
    settings: { timer: false, sound: false, music: true },
  };
  const parent = async (start: Start = {}) => {
    const it = world({ save: SAVE, account: one, choice: "tala", ...start });
    it.storage.items.set(BROKEN_KEY, "{");
    it.tab().start();
    await settle();
    await it.release();
    return it;
  };

  test("sends what is not sent, signs out, and then clears the child's part", async () => {
    const it = await parent();
    it.state.online = false;
    it.tab().save.finishShift("1-2", outcome);
    it.tab().save.setPlayer("bimo");
    await settle();
    it.state.online = true;
    const leaving = it.tab().account.signOut();
    await settle();
    expect(it.log).toEqual(["me", "save"]);
    await it.release();
    expect(it.log).toEqual(["me", "save", "signOut"]);
    // Not before the server has done it.
    expect(it.device().profileId).toBe(IDS.A);
    await it.release();
    expect(await leaving).toBeUndefined();
    expect(it.device()).toEqual({ ...fresh(), settings: SAVE.settings! });
    expect([...it.storage.items.keys()]).toEqual([KEY]);
    expect(it.accounts.A).toEqual({ player: "bimo", results: { "1-1": STAR, "1-2": STAR } });
    flush();
    expect(it.tab().account.view()).toEqual({ show: "signedOut" });
  });

  test("without internet or with a failing server nothing changes", async () => {
    for (const mode of ["offline", "unavailable", "lost"] as const) {
      // First with a star to send, then the sign-out itself.
      for (const unsent of [true, false]) {
        const it = await parent(unsent ? { account: {} } : {});
        if (unsent) {
          await it.release("offline");
        }
        const before = it.storage.items.get(KEY);
        const leaving = it.tab().account.signOut();
        await settle();
        await it.release(mode);
        expect(await leaving).toBe(mode === "lost" ? "offline" : mode);
        expect(it.storage.items.get(KEY)).toBe(before);
        expect(it.storage.items.has(ACCOUNT_KEY)).toBe(true);
        expect(it.storage.items.has(BROKEN_KEY)).toBe(true);
      }
    }
    const off = await parent();
    off.state.online = false;
    expect(await off.tab().account.signOut()).toBe("offline");
    expect(off.log).toEqual(["me"]);
  });

  test("a star from another tab during the sign-out keeps the save", async () => {
    const it = await parent();
    const leaving = it.tab().account.signOut();
    await settle();
    it.other.save.finishShift("1-2", outcome);
    await settle();
    // The Worker answers the sign-out first, and then the other tab's.
    await it.release();
    expect(await leaving).toBeUndefined();
    expect(it.device()).toMatchObject({ profileId: IDS.A, progress: { "1-2": STAR } });
    flush();
    expect(it.tab().account.view()).toEqual({ show: "ended" });
  });

  test("a stage that this build cannot send keeps the save", async () => {
    const it = await parent({ save: { ...SAVE, progress: { ...one, "7-1": STAR } } });
    const leaving = it.tab().account.signOut();
    await settle();
    await it.release();
    await leaving;
    expect(it.log).toEqual(["me", "signOut"]);
    expect(it.device().progress).toEqual({ ...one, "7-1": STAR });
  });

  test("a session or consent that is gone signs nothing out, and keeps the save", async () => {
    for (const gone of ["session", "consent"] as const) {
      // The join of the start did not get through, so there is something to send.
      const it = await parent({ account: {} });
      await it.release("offline");
      const before = it.storage.items.get(KEY);
      it.tab().save.setPlayer("bimo");
      await settle();
      await it.release("offline");
      if (gone === "session") {
        it.expire();
      } else {
        it.state.consentNeeded = true;
      }
      const leaving = it.tab().account.signOut();
      await settle();
      await it.release();
      expect(await leaving).toBeUndefined();
      expect(it.log).not.toContain("signOut");
      expect(it.device()).toMatchObject({ profileId: IDS.A, progress: one, player: "bimo" });
      expect(it.storage.items.get(KEY)).not.toBe(before);
      flush();
      const view = it.tab().account.view();
      expect(view).toMatchObject(
        gone === "session" ? { show: "ended" } : { show: "signedIn", consentNeeded: true },
      );
    }
  });

  test("a save of another account is neither sent nor cleared", async () => {
    const it = world({ save: { ...SAVE, profileId: IDS.B } });
    const before = it.storage.items.get(KEY);
    const leaving = it.tab().account.signOut();
    await settle();
    await it.release();
    await it.release();
    expect(await leaving).toBeUndefined();
    expect(it.log).toEqual(["me", "signOut"]);
    expect(it.storage.items.get(KEY)).toBe(before);
  });
});
