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
import type { Question } from "./account";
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
const starsOf = (progress: Progress) =>
  Object.values(progress).reduce((sum, best) => sum + best!.stars, 0);

// An answer of the parent: what was tapped, for which save and which account.
type Yes = { which: "combine" | "useAccount"; parent: Parent; save: SaveData };

type Start = {
  // The save on the device. Null is no save yet.
  readonly save?: Partial<SaveData> | null;
  readonly account?: Progress;
  readonly choice?: Player | null;
  readonly signedIn?: Parent | undefined;
  readonly consentNeeded?: boolean;
  // The question is on the card before the events start.
  readonly asked?: boolean;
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
  // A sign-out or "Pakai akun" cleared the child's part, and nobody has signed in since.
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
  // Every write of the save is checked, not only the state after a step. `yes`: the parent's answer
  // that is on its way in the tab that writes.
  const checkWrite = (before: SaveData, after: SaveData, yes?: Yes) => {
    cleared ||= before.profileId !== null && after.profileId === null;
    if (cleared && after.profileId !== null) {
      broken.push("a cleared save came back");
    }
    // The save that the parent saw, now joined to the account that the parent saw.
    const answered =
      yes !== undefined &&
      after.profileId === IDS[yes.parent] &&
      before.profileId === yes.save.profileId &&
      count(raises(before.progress, yes.save.progress)) === 0;
    if (count(raises(before.progress, after.progress)) > 0) {
      const signedOut = before.profileId !== null && after.profileId === null;
      const missing = signedOut
        ? raises(before.progress, accounts[ownerOf(before.profileId)].results)
        : raises(before.progress, after.progress);
      // Only the second yes takes away a star that no account has.
      if (count(missing) > 0 && !(answered && yes.which === "useAccount")) {
        broken.push(`lost from the device: ${Object.keys(missing).join()}`);
      }
    }
    // "Combine": the parent says that these are the same child's stars.
    if (answered && yes.which === "combine") {
      for (const stage of Object.keys(before.progress)) {
        origin.set(stage, yes.parent);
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
  // A choice reached the Worker after one that was sent later. The Worker keeps the one that came
  // last, and the device hears of it at the next visit.
  let chosen = 0;
  let overtaken = false;

  function openTab() {
    // `waits`: the store says that there is a question, for which the card may come by itself.
    const tab: { dead: boolean; waits: boolean; yes?: Yes | undefined } = {
      dead: false,
      waits: false,
    };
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
        const nth = sentBodies.push(sent);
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
            if (sent.player) {
              overtaken ||= nth < chosen;
              chosen = nth;
            }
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
          const after = read(value);
          const joins = before.profileId === after.profileId ? null : after.profileId;
          const theirs = told.get(joins as ProfileId) ?? {};
          // Another account's save, or better stars of a guest than the account's.
          const asks =
            before.profileId !== null ||
            (count(theirs) > 0 && count(raises(before.progress, theirs)) > 0);
          if (joins && asks && !tab.yes) {
            broken.push("joined without the parent's answer");
          }
          checkWrite(before, after, tab.yes);
        }
        items.set(key, value);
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
      askWhose: (asked) => {
        tab.waits = asked;
      },
    });
    // The parent answers what the card shows now.
    const answer = (which: Yes["which"]) => {
      flush();
      const view = account.view();
      if (tab.yes || !account.question() || view?.show !== "signedIn") {
        return undefined;
      }
      tab.yes = { which, parent: view.email.startsWith("A") ? "A" : "B", save: read() };
      return account[which]().finally(() => (tab.yes = undefined));
    };
    const start = () => {
      if (save.latest().profileId !== null || mark.has()) {
        void account.sync();
      }
    };
    return Object.assign(tab, { save, mark, account, start, answer });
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
    combine: () => void tab.answer("combine"),
    useAccount: () => void tab.answer("useAccount"),
    // The card is closed before an answer: the game has nothing to do.
    close: () => {},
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
    flush();
    for (const it of [tab, other]) {
      if (it.waits !== (it.account.question() !== undefined)) {
        broken.push("a card may come by itself without a question, or a question has none");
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
      const theirs = accounts[parent].results;
      const asks =
        device.profileId === null
          ? count(theirs) > 0 && count(raises(device.progress, theirs)) > 0
          : device.profileId !== IDS[parent];
      flush();
      if (asks) {
        // Left as it is, with the question and its numbers.
        expect(tab.account.question()).toEqual({
          from: device.profileId === null ? "guest" : "other",
          here: starsOf(device.progress),
          there: starsOf(theirs),
        } satisfies Question);
      } else {
        expect(tab.account.question()).toBeUndefined();
        expect(device.profileId).toBe(IDS[parent]);
        expect(raises(device.progress, theirs)).toEqual({});
        expect(device.playerToSend).toBeUndefined();
        const player = accounts[parent].player;
        if (device.player && player && !overtaken) {
          expect(device.player).toBe(player);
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
  "combine",
  "useAccount",
] as const;

const one: Progress = { "1-1": STAR };
const STARTS: Record<string, Start> = {
  joined: { save: { profileId: IDS.A, progress: one }, account: one },
  "joined, with a star to send": { save: { profileId: IDS.A, progress: one } },
  guest: { save: { progress: one } },
  "guest, stars on both sides": { save: { progress: one }, account: { "1-2": STAR } },
  "guest without stars": { account: one, choice: "tala" },
  "another account's save": {
    save: { profileId: IDS.B, progress: one, player: "bimo" },
    account: { "1-2": STAR },
  },
  "another account's save, for an account without stars": {
    save: { profileId: IDS.B, progress: one, player: "bimo" },
  },
  "guest, asked": { save: { progress: one }, account: { "1-2": STAR }, asked: true },
  "another account's save, asked": {
    save: { profileId: IDS.B, progress: one, player: "bimo" },
    account: { "1-2": STAR },
    choice: "tala",
    asked: true,
  },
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
            if (start.asked) {
              await it.release();
            }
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
    const pool = [
      ...EVENTS,
      "close",
      ...(["ok", "ok", "ok", "ok", "ok", "late", "shift", "out", "inA"] as const),
      ...(["combine", "combine", "useAccount", "useAccount"] as const),
    ] as const;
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

// System design section 5, "Join device progress with account progress".
describe("whose stars they are", () => {
  const GOLD: Best = { stars: 3, gold: true };
  // The device has a better star than the account: 2 stars here, 5 there.
  const SAVE: Partial<SaveData> = {
    player: "bimo",
    progress: one,
    failsInARow: { "1-2": 2 },
    seen: ["market"],
    settings: { timer: false, sound: false, music: true },
  };
  const ACCOUNT: Progress = { "1-2": GOLD, "1-3": STAR };
  const GUEST = { from: "guest", here: 2, there: 5 } as const;

  // After the start of the game, with the account heard.
  const started = async (start: Start = {}) => {
    const it = world({ save: SAVE, account: ACCOUNT, choice: "tala", ...start });
    it.tab().start();
    await settle();
    await it.release();
    return it;
  };
  const question = (it: Awaited<ReturnType<typeof started>>) => {
    flush();
    return it.tab().account.question();
  };
  // Both sides as they are now, byte for byte.
  const sides = (it: Awaited<ReturnType<typeof started>>) =>
    JSON.stringify([[...it.storage.items], it.accounts]);
  const answer = async (
    it: Awaited<ReturnType<typeof started>>,
    which: "combine" | "useAccount",
    mode: Mode = "ok",
  ) => {
    const done = it.tab().answer(which);
    await settle();
    await it.release(mode);
    return done;
  };

  test("none better on the device: takes the account's, and asks nothing", async () => {
    const it = await started({
      save: { progress: one },
      account: { "1-1": GOLD, "1-2": STAR },
      choice: null,
    });
    expect(question(it)).toBeUndefined();
    expect(it.tab().waits).toBe(false);
    expect(it.device()).toMatchObject({
      profileId: IDS.A,
      progress: { "1-1": GOLD, "1-2": STAR },
    });
    expect(it.log).toEqual(["me"]);
  });

  test("better on the device: asks, and writes and sends nothing", async () => {
    const it = world({ save: SAVE, account: ACCOUNT, choice: "tala" });
    const before = sides(it);
    await it.drain();
    expect(question(it)).toEqual(GUEST);
    expect(it.tab().waits).toBe(true);
    expect(sides(it)).toBe(before);
    expect(it.log).not.toContain("save");
  });

  test("a save of another account is asked about, also with no stars on either side", async () => {
    for (const progress of [one, {}]) {
      for (const account of [{ "1-2": STAR }, {}]) {
        const it = world({ save: { profileId: IDS.B, progress }, account });
        const before = sides(it);
        await it.drain();
        expect(question(it)).toEqual({
          from: "other",
          here: count(progress) * 2,
          there: count(account) * 2,
        });
        expect(it.tab().waits).toBe(true);
        expect(sides(it)).toBe(before);
        expect(it.log).not.toContain("save");
      }
    }
  });

  test("Combine: joined here first, then sent, and both sides have the best", async () => {
    const it = await started();
    await answer(it, "combine");
    const best = { ...ACCOUNT, ...one };
    // Before the Worker has answered, and so also when it never does.
    expect(it.device()).toMatchObject({
      profileId: IDS.A,
      progress: best,
      player: "bimo",
      playerToSend: true,
    });
    expect(question(it)).toBeUndefined();
    await it.release();
    expect(it.accounts.A).toEqual({ player: "bimo", results: best });
    expect(it.device().progress).toEqual(best);
    expect(it.device().playerToSend).toBeUndefined();
  });

  test("Combine of another account's save: its choice goes too, and that account keeps its own", async () => {
    const it = await started({ save: { ...SAVE, profileId: IDS.B } });
    it.accounts.B.results = one;
    await answer(it, "combine");
    await it.release();
    expect(it.accounts.A).toEqual({ player: "bimo", results: { ...ACCOUNT, ...one } });
    expect(it.accounts.B).toEqual({ player: null, results: one });
    expect(it.device()).toMatchObject({ profileId: IDS.A, player: "bimo" });
  });

  test("Pakai akun: the child's part goes and the account's comes, in one write", async () => {
    for (const profileId of [null, IDS.B]) {
      const it = await started({ save: { ...SAVE, profileId } });
      it.storage.items.set(BROKEN_KEY, "{");
      const { items } = it.storage;
      const set = items.set.bind(items);
      const writes: Array<string> = [];
      items.set = (key, value) => {
        writes.push(key);
        return set(key, value);
      };
      await answer(it, "useAccount");
      expect(writes.filter((key) => key === KEY)).toEqual([KEY]);
      expect(it.device()).toEqual({
        ...fresh(),
        settings: SAVE.settings!,
        profileId: IDS.A,
        player: "tala",
        progress: ACCOUNT,
      });
      expect(items.has(BROKEN_KEY)).toBe(false);
      expect(question(it)).toBeUndefined();
      // The choice that went is never sent.
      await it.drain();
      expect(it.log).not.toContain("save");
      expect(it.accounts.A).toEqual({ player: "tala", results: ACCOUNT });
    }
  });

  test("Pakai akun of an account without a choice or a star clears the choice", async () => {
    const it = await started({ save: { ...SAVE, profileId: IDS.B }, account: {}, choice: null });
    await answer(it, "useAccount");
    await it.drain();
    expect(it.device()).toMatchObject({ profileId: IDS.A, progress: {}, player: null });
    expect(it.device().playerToSend).toBeUndefined();
    expect(it.accounts.A).toEqual({ player: null, results: {} });
  });

  test("closed before an answer: neither side changes, and it is still there at the next start", async () => {
    const it = await started();
    const before = sides(it);
    // The card is closed and opened again, and the internet returns.
    void it.tab().account.look();
    await settle();
    await it.release();
    await it.step("online");
    await it.release();
    expect(question(it)).toEqual(GUEST);
    expect(sides(it)).toBe(before);
    // New numbers too.
    it.tab().save.finishShift("1-4", outcome);
    await settle();
    await it.release();
    expect(question(it)).toEqual({ ...GUEST, here: 4 });

    await it.step("reload");
    await it.release();
    expect(question(it)).toEqual({ ...GUEST, here: 4 });
    expect(it.tab().waits).toBe(true);
    expect(it.accounts.A.results).toEqual(ACCOUNT);
    expect(it.device().profileId).toBeNull();
  });

  // The card that would come by itself waits for a map, or is still downloading.
  test("a session that ends before the card is up: the store takes the question back", async () => {
    const it = await started();
    expect(it.tab().waits).toBe(true);
    it.expire();
    // The shift ends.
    await it.step("shift");
    while (it.pending.length > 0) {
      await it.release();
    }
    expect(question(it)).toBeUndefined();
    expect(it.tab().waits).toBe(false);
  });

  test("another tab that answers before the card is up: the store takes the question back", async () => {
    const it = await started();
    expect(it.tab().waits).toBe(true);
    await it.step("card");
    void it.other.account.look();
    await settle();
    while (it.pending.length > 0) {
      await it.release();
    }
    void it.other.answer("combine");
    await settle();
    while (it.pending.length > 0) {
      await it.release();
    }
    await it.step("shift");
    while (it.pending.length > 0) {
      await it.release();
    }
    expect(question(it)).toBeUndefined();
    expect(it.tab().waits).toBe(false);
  });

  test("the same numbers keep the same question, so that the card does not start over", async () => {
    const it = await started();
    const shown = question(it);
    await it.step("online");
    await it.release();
    expect(question(it)).toBe(shown);
  });

  for (const which of ["combine", "useAccount"] as const) {
    test(`${which}: a star from another tab since asks again, with the new numbers`, async () => {
      const it = await started();
      it.other.save.finishShift("1-4", outcome);
      await settle();
      // The other tab's question of the server, and then this tab's.
      while (it.pending.length > 0) {
        await it.release();
      }
      await answer(it, which);
      expect(it.device()).toMatchObject({ profileId: null, progress: { ...one, "1-4": STAR } });
      expect(it.accounts.A.results).toEqual(ACCOUNT);
      expect(question(it)).toEqual({ ...GUEST, here: 4 });
    });

    test(`${which}: stars from another phone since ask again, with the new numbers`, async () => {
      const it = await started();
      await it.step("elsewhere");
      const theirs = it.accounts.A.results;
      await answer(it, which);
      expect(it.device()).toMatchObject({ profileId: null, progress: one });
      expect(it.accounts.A.results).toEqual(theirs);
      expect(question(it)).toEqual({ ...GUEST, there: 7 });
    });

    test(`${which}: another parent who signed in since gets nothing removed`, async () => {
      // Also one whose account has the very same stars.
      for (const theirs of [{ "1-4": STAR }, ACCOUNT]) {
        const it = await started();
        it.accounts.B.results = theirs;
        it.signIn("B");
        await answer(it, which);
        expect(it.device()).toMatchObject({ profileId: null, progress: one });
        expect(it.accounts.A.results).toEqual(ACCOUNT);
        expect(it.accounts.B.results).toEqual(theirs);
        expect(question(it)).toEqual({ ...GUEST, there: starsOf(theirs) });
        expect(it.tab().account.view()).toMatchObject({ email: "B@dev.test" });
      }
    });

    test(`${which}: after a sign-out elsewhere the question goes, and nothing changes`, async () => {
      const it = await started();
      const before = it.storage.items.get(KEY);
      it.expire();
      await answer(it, which);
      expect(it.storage.items.get(KEY)).toBe(before);
      expect(question(it)).toBeUndefined();
      expect(it.tab().account.view()).toEqual({ show: "signedOut" });
    });

    test(`${which}: Keluar while it is on its way removes nothing`, async () => {
      const it = await started();
      const before = it.storage.items.get(KEY);
      const done = it.tab().answer(which);
      const leaving = it.tab().account.signOut();
      await settle();
      while (it.pending.length > 0) {
        await it.release();
      }
      await Promise.all([done, leaving]);
      expect(it.storage.items.get(KEY)).toBe(before);
      expect(it.accounts.A.results).toEqual(ACCOUNT);
      expect(question(it)).toBeUndefined();
    });

    test(`${which}: without internet or with a failing server the save stays as it was`, async () => {
      for (const mode of ["offline", "unavailable", "lost"] as const) {
        const it = await started();
        const before = sides(it);
        expect(await answer(it, which, mode)).toBe(mode === "lost" ? "offline" : mode);
        expect(sides(it)).toBe(before);
        expect(question(it)).toEqual(GUEST);
      }
      const off = await started();
      off.state.online = false;
      expect(await off.tab().answer(which)).toBe("offline");
      expect(off.log).toEqual(["me"]);
    });
  }

  test("a server that fails after Combine leaves the save completely joined", async () => {
    for (const mode of ["offline", "unavailable", "lost"] as const) {
      const it = await started();
      await answer(it, "combine");
      await it.release(mode);
      expect(it.device()).toMatchObject({ profileId: IDS.A, progress: { ...ACCOUNT, ...one } });
      void it.tab().account.sync();
      await settle();
      while (it.pending.length > 0) {
        await it.release();
      }
      expect(it.accounts.A.results).toEqual({ ...ACCOUNT, ...one });
    }
  });

  test("a lost answer after Combine, then another parent: asked, and gets nothing", async () => {
    const it = await started();
    await answer(it, "combine");
    await it.release("lost");
    it.expire();
    await it.step("inB");
    await it.release();
    expect(question(it)).toEqual({ from: "other", here: 7, there: 0 });
    expect(it.accounts.B.results).toEqual({});
  });

  test("two taps are one answer", async () => {
    const it = await started();
    const first = it.tab().account.combine();
    const second = it.tab().account.useAccount();
    expect(second).toBe(first);
    flush();
    expect(it.tab().account.sending()).toBe("combine");
    await settle();
    expect(it.log).toEqual(["me", "me"]);
  });

  test("before the consent there is no question", async () => {
    const it = await started({ consentNeeded: true });
    expect(question(it)).toBeUndefined();
    expect(it.tab().waits).toBe(false);
  });

  test("a sign-out elsewhere clears for good, also for a pass that an answer overtook", async () => {
    const it = await started();
    // A pass that waits for the server, and an answer that asks after it.
    void it.tab().account.sync();
    const done = it.tab().answer("useAccount");
    await settle();
    await it.release("ok", 1);
    await done;
    const leaving = it.other.account.signOut();
    await settle();
    await it.release("ok", 1);
    await it.release("ok", 1);
    await leaving;
    expect(it.device()).toMatchObject({ profileId: null, progress: {} });
    await it.release();
    expect(it.device()).toMatchObject({ profileId: null, progress: {} });
    it.check();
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
