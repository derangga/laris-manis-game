import { ProfileId } from "@laris/protocol/ids";
import { afterEach, describe, expect, setSystemTime, test } from "bun:test";
import * as Schema from "effect/Schema";
import { flush } from "solid-js";
import { createSave, KEY } from "../save/save";
import { createAccount } from "./account";
import type { AgreeAnswer, MeAnswer, Removed, SaveAnswer, Trouble } from "./client";
import { createIntent, INTENT_KEY } from "./intent";
import { ACCOUNT_KEY, createMark } from "./mark";

const PARENT = { email: "ibu@contoh.test", consentNeeded: true, profile: null };
const ME: MeAnswer = { show: "signedIn", account: PARENT };
const SIGNED_IN = { show: "signedIn", email: "ibu@contoh.test", consentNeeded: true } as const;
const ME_ANSWERS: ReadonlyArray<MeAnswer> = [
  ME,
  { show: "signedOut" },
  { show: "offline" },
  { show: "unavailable" },
];
const SIGN_OUT_ANSWERS: ReadonlyArray<Trouble | undefined> = [undefined, "offline", "unavailable"];

// Kept as the device wrote it, spaces and all, so that a rewrite would show.
const stored = (profileId: string | null) =>
  `{"version":1, "player":"tala", "progress":{"1-1":{"stars":3,"gold":true}}, "failsInARow":{}, "settings":{"timer":true,"sound":false,"music":false}, "profileId":${JSON.stringify(profileId)}}`;

function memory(entries: ReadonlyArray<[string, string]>) {
  const map = new Map(entries);
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

// Answers when the test says so, so that it can choose the order.
function later<T>() {
  const calls: Array<(answer: T) => void> = [];
  return {
    calls,
    ask: () =>
      new Promise<T>((resolve) => {
        calls.push(resolve);
      }),
  };
}

function device({ marked = false, profileId = null as string | null, online = true } = {}) {
  const storage = memory([
    [KEY, stored(profileId)],
    ...(marked ? ([[ACCOUNT_KEY, "1"]] as Array<[string, string]>) : []),
  ]);
  const save = createSave(() => storage);
  const mark = createMark(() => storage);
  const me = later<MeAnswer>();
  const signOut = later<Trouble | undefined>();
  const agree = later<AgreeAnswer>();
  const decline = later<Trouble | undefined>();
  const put = later<SaveAnswer>();
  const remove = later<Removed>();
  const gone = later<boolean | undefined>();
  // The profiles that a DELETE named.
  const named: Array<string> = [];
  const tab = memory([]);
  const intent = createIntent(() => tab);
  const state = { online, left: 0 };
  const account = createAccount(
    {
      me: me.ask,
      save: put.ask,
      signOut: signOut.ask,
      agree: agree.ask,
      decline: decline.ask,
      remove: (id) => {
        named.push(id);
        return remove.ask();
      },
      gone: gone.ask,
    },
    {
      mark,
      save,
      intent,
      online: () => state.online,
      leave: () => {
        state.left++;
      },
      askWhose: () => {},
    },
  );
  const untouched = () => {
    expect(storage.map.get(KEY)).toBe(stored(profileId));
    expect([...storage.map.keys()].filter((key) => key !== ACCOUNT_KEY)).toEqual([KEY]);
  };
  return {
    account,
    mark,
    storage,
    save,
    me,
    signOut,
    agree,
    decline,
    put,
    remove,
    gone,
    named,
    tab,
    intent,
    state,
    untouched,
  };
}

describe("look", () => {
  test("asks nothing for a guest", async () => {
    const { account, me, untouched } = device();
    expect(await account.look()).toEqual({ show: "signedOut" });
    expect(me.calls).toHaveLength(0);
    untouched();
  });

  test("asks for a mark, a joined save or a return from Google", async () => {
    for (const { options, returned } of [
      { options: { marked: true }, returned: undefined },
      { options: { profileId: "p" }, returned: undefined },
      { options: {}, returned: "ok" as const },
    ]) {
      const { account, me, mark } = device(options);
      const seen = account.look(returned);
      me.calls[0]!(ME);
      expect(await seen).toEqual(SIGNED_IN);
      expect(mark.has()).toBe(true);
    }
  });

  test("an ended session is said only for a joined save, which keeps the mark", async () => {
    const { account, me, mark, untouched } = device({ marked: true, profileId: "p" });
    const seen = account.look();
    me.calls[0]!({ show: "signedOut" });
    expect(await seen).toEqual({ show: "ended" });
    expect(mark.has()).toBe(true);
    expect(account.view()).toEqual({ show: "ended" });
    untouched();
  });

  test("without a profile it is the plain sign-in view, also the second time", async () => {
    const { account, me, mark, untouched } = device({ marked: true });
    const seen = account.look();
    me.calls[0]!({ show: "signedOut" });
    expect(await seen).toEqual({ show: "signedOut" });
    expect(mark.has()).toBe(false);
    expect(await account.look()).toEqual({ show: "signedOut" });
    expect(me.calls).toHaveLength(1);
    untouched();
  });

  // `/?masuk=batal` can be sent to anyone.
  test("a cancelled sign-in asks with a mark only, and may find a parent signed in", async () => {
    const parent = device({ marked: true });
    const seen = parent.account.look("batal");
    parent.me.calls[0]!(ME);
    expect(await seen).toEqual(SIGNED_IN);

    const guest = device();
    expect(await guest.account.look("batal")).toEqual({ show: "signedOut" });
    expect(guest.me.calls).toHaveLength(0);
  });

  test("waits for a sign-out that is on its way, and the card follows", async () => {
    const { account, me, signOut } = device({ marked: true });
    const first = account.look();
    me.calls[0]!(ME);
    await first;
    const leaving = account.signOut();
    // The card is closed and opened again.
    const again = account.look();
    await Bun.sleep(0);
    expect(me.calls).toHaveLength(1);
    signOut.calls[0]!(undefined);
    await leaving;
    expect(await again).toEqual({ show: "signedOut" });
    expect(account.view()).toEqual({ show: "signedOut" });
    expect(me.calls).toHaveLength(1);
  });

  test("a lost connection or a server problem is never signed out, and keeps the mark", async () => {
    for (const show of ["offline", "unavailable"] as const) {
      const { account, me, mark } = device({ marked: true });
      const seen = account.look();
      me.calls[0]!({ show });
      expect(await seen).toEqual({ show });
      expect(mark.has()).toBe(true);
    }
    const off = device({ online: false });
    expect(await off.account.look()).toEqual({ show: "offline" });
    expect(off.me.calls).toHaveLength(0);
  });

  test("a second look waits for the first", async () => {
    const { account, me } = device({ marked: true });
    const both = Promise.all([account.look(), account.look()]);
    me.calls[0]!(ME);
    expect(await both).toEqual([SIGNED_IN, SIGNED_IN]);
    expect(me.calls).toHaveLength(1);
  });
});

describe("sign in", () => {
  test("sets the mark before it leaves", () => {
    const { account, mark, state } = device();
    expect(account.signIn()).toBe(true);
    expect([mark.has(), state.left]).toEqual([true, 1]);
  });

  test("does not leave without internet", () => {
    const { account, mark, state } = device({ online: false });
    expect(account.signIn()).toBe(false);
    expect([mark.has(), state.left]).toEqual([false, 0]);
  });

  test("keeps the mark of the tap when an older answer says signed out", async () => {
    const { account, me, mark } = device({ marked: true });
    const seen = account.look();
    account.signIn();
    me.calls[0]!({ show: "signedOut" });
    expect(await seen).toEqual({ show: "signedOut" });
    expect(mark.has()).toBe(true);
  });

  // Back from Google by the back button, through the back/forward cache.
  test("a tap that came back without a session gives the plain view again", async () => {
    const { account, me, mark } = device();
    account.signIn();
    const seen = account.look();
    me.calls[0]!({ show: "signedOut" });
    expect(await seen).toEqual({ show: "signedOut" });
    expect(mark.has()).toBe(false);
  });

  test("the mark is read when it is asked, as another tab may have changed it", () => {
    const { mark, storage } = device();
    storage.setItem(ACCOUNT_KEY, "1");
    expect(mark.has()).toBe(true);
    mark.sync();
    flush();
    expect(mark.marked()).toBe(true);
    storage.removeItem(ACCOUNT_KEY);
    expect(mark.has()).toBe(false);
  });

  test("a full storage that can still be read keeps the mark for this visit", () => {
    const full = createMark(() => ({
      ...memory([]),
      setItem: () => {
        throw new Error("full");
      },
    }));
    full.set();
    expect(full.has()).toBe(true);
  });

  test("goes on with blocked storage", () => {
    const blocked = createMark(() => {
      throw new Error("blocked");
    });
    blocked.set();
    expect(blocked.has()).toBe(true);
    blocked.remove();
    expect(blocked.has()).toBe(false);
  });
});

describe("sign out", () => {
  test("removes the mark once the server has done it, with one request for two taps", async () => {
    const { account, signOut, mark, untouched } = device({ marked: true });
    const both = Promise.all([account.signOut(), account.signOut()]);
    expect(mark.has()).toBe(true);
    signOut.calls[0]!(undefined);
    expect(await both).toEqual([undefined, undefined]);
    expect(signOut.calls).toHaveLength(1);
    expect(mark.has()).toBe(false);
    untouched();
  });

  test("stays signed in when it did not go through", async () => {
    for (const trouble of ["offline", "unavailable"] as const) {
      const { account, signOut, mark, untouched } = device({ marked: true });
      const done = account.signOut();
      signOut.calls[0]!(trouble);
      expect(await done).toBe(trouble);
      expect(mark.has()).toBe(true);
      untouched();
    }
  });
});

describe("the consent text", () => {
  const AGREED: AgreeAnswer = {
    show: "agreed",
    profile: {
      id: Schema.decodeSync(ProfileId)("7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b10"),
      player: null,
      results: [],
    },
  };
  const parent = async (options = {}) => {
    const it = device({ marked: true, ...options });
    const looked = it.account.look();
    it.me.calls[0]!(ME);
    await looked;
    return it;
  };

  const answerOf = (changes: Partial<typeof PARENT> = {}): MeAnswer => ({
    show: "signedIn",
    account: { ...PARENT, ...changes },
  });
  const AGREED_ME = answerOf({ consentNeeded: false });
  const agreedView = { ...SIGNED_IN, consentNeeded: false };
  // Until the store has sent its next request.
  const settle = () => Bun.sleep(0);

  test("a yes that another tab's clear overtook brings no stars back", async () => {
    const { id } = AGREED.profile;
    const it = await parent({ profileId: id });
    const done = it.account.agree();
    // Another tab hears that the account is deleted, and clears the save.
    createSave(() => it.storage).clearDeleted(id);
    it.agree.calls[0]!({
      ...AGREED,
      profile: { ...AGREED.profile, results: [{ stageId: "1-2", stars: 3, gold: true }] },
    });
    await settle();
    it.me.calls[1]!({ show: "unavailable" });
    await done;
    await settle();
    expect(it.save.latest()).toMatchObject({ profileId: null, progress: {} });
  });

  test("Setuju shows the parent as one who agreed", async () => {
    const { account, me, agree, mark, untouched } = await parent();
    const both = Promise.all([account.agree(), account.agree()]);
    agree.calls[0]!(AGREED);
    await settle();
    me.calls[1]!(AGREED_ME);
    expect(await both).toEqual([undefined, undefined]);
    flush();
    expect(agree.calls).toHaveLength(1);
    expect(account.view()).toEqual(agreedView);
    expect(mark.has()).toBe(true);
    untouched();
  });

  test("a yes that was answered stays when /api/me then does not answer", async () => {
    const { account, me, agree } = await parent();
    const done = account.agree();
    agree.calls[0]!(AGREED);
    await settle();
    me.calls[1]!({ show: "unavailable" });
    expect(await done).toBeUndefined();
    flush();
    expect(account.view()).toEqual({ ...agreedView, profileId: expect.any(String) });
  });

  test("another tab signed in as another parent meanwhile: the card names that one", async () => {
    const { account, me, agree } = await parent();
    const done = account.agree();
    agree.calls[0]!(AGREED);
    await settle();
    me.calls[1]!(answerOf({ email: "sari@contoh.test", consentNeeded: false }));
    await done;
    flush();
    expect(account.view()).toEqual({ ...agreedView, email: "sari@contoh.test" });
  });

  test("an answer of /api/me that was asked for before Setuju does not bring the text back", async () => {
    const { account, me, agree } = await parent();
    const looked = account.look();
    const agreed = account.agree();
    agree.calls[0]!(AGREED);
    await settle();
    me.calls[2]!(AGREED_ME);
    await agreed;
    me.calls[1]!(ME);
    expect(await looked).toEqual(agreedView);
    flush();
    expect(account.view()).toEqual(agreedView);
  });

  test("while one answer is on its way the other is not sent, in both orders", async () => {
    const yesFirst = await parent();
    const yes = yesFirst.account.agree();
    expect(yesFirst.account.decline()).toBe(yes);
    flush();
    expect(yesFirst.account.sending()).toBe("agree");
    yesFirst.agree.calls[0]!(AGREED);
    await settle();
    yesFirst.me.calls[1]!(AGREED_ME);
    await yes;
    flush();
    expect(yesFirst.account.sending()).toBeUndefined();
    expect(yesFirst.decline.calls).toHaveLength(0);

    const noFirst = await parent();
    const no = noFirst.account.decline();
    expect(noFirst.account.agree()).toBe(no);
    flush();
    expect(noFirst.account.sending()).toBe("decline");
    noFirst.me.calls[1]!(ME);
    await settle();
    noFirst.decline.calls[0]!(undefined);
    await no;
    flush();
    expect(noFirst.account.sending()).toBeUndefined();
    expect(noFirst.agree.calls).toHaveLength(0);
  });

  test("a card that is opened again waits for the answer on its way", async () => {
    const { account, me, agree } = await parent();
    const agreed = account.agree();
    const looked = account.look();
    await settle();
    expect(me.calls).toHaveLength(1);
    agree.calls[0]!({ show: "unavailable" });
    await settle();
    me.calls[1]!(ME);
    expect(await agreed).toBe("unavailable");
    await settle();
    me.calls[2]!(ME);
    expect(await looked).toEqual(SIGNED_IN);
  });

  test("a Setuju with no good answer shows what the server has", async () => {
    for (const show of ["offline", "unavailable", "newer"] as const) {
      for (const [after, said, view] of [
        // The yes got through all the same.
        [AGREED_ME, undefined, agreedView],
        [ME, show, SIGNED_IN],
        [{ show: "unavailable" }, show, SIGNED_IN],
      ] as const) {
        const { account, me, agree, mark, untouched } = await parent();
        const done = account.agree();
        agree.calls[0]!({ show });
        await settle();
        me.calls[1]!(after);
        expect(await done).toBe(said);
        flush();
        expect(account.view()).toEqual(view);
        expect(mark.has()).toBe(true);
        untouched();
      }
    }
  });

  test("Tidak setuju asks first, and sends nothing for a parent who agreed or without an answer", async () => {
    for (const [first, said, view] of [
      [AGREED_ME, undefined, agreedView],
      [{ show: "offline" }, "offline", SIGNED_IN],
      [{ show: "unavailable" }, "unavailable", SIGNED_IN],
    ] as const) {
      const { account, me, decline, mark, untouched } = await parent();
      const done = account.decline();
      me.calls[1]!(first);
      expect(await done).toBe(said);
      flush();
      expect(decline.calls).toHaveLength(0);
      expect(account.view()).toEqual(view);
      expect(mark.has()).toBe(true);
      untouched();
    }
    for (const trouble of ["offline", "unavailable"] as const) {
      const { account, me, decline, mark, untouched } = await parent();
      const done = account.decline();
      me.calls[1]!(ME);
      await settle();
      decline.calls[0]!(trouble);
      expect(await done).toBe(trouble);
      flush();
      expect(account.view()).toEqual(SIGNED_IN);
      expect(mark.has()).toBe(true);
      untouched();
    }
  });

  test("without internet nothing is sent", async () => {
    const { account, me, agree, decline, state } = await parent();
    state.online = false;
    expect(await account.agree()).toBe("offline");
    expect(await account.decline()).toBe("offline");
    expect([me.calls.length, agree.calls.length, decline.calls.length]).toEqual([1, 0, 0]);
  });

  test("a session that ended meanwhile goes back to sign-in", async () => {
    for (const [profileId, show] of [
      [null, "signedOut"],
      ["p", "ended"],
    ] as const) {
      const { account, me, agree, mark, untouched } = await parent({ profileId });
      const done = account.agree();
      agree.calls[0]!({ show: "signedOut" });
      await settle();
      me.calls[1]!({ show: "signedOut" });
      expect(await done).toBeUndefined();
      flush();
      expect(account.view()).toEqual({ show });
      expect(mark.has()).toBe(profileId !== null);
      untouched();
    }
  });

  test("Tidak setuju removes the mark, and the save stays byte for byte", async () => {
    for (const profileId of [null, "p"]) {
      const { account, me, decline, mark, untouched } = await parent({ profileId });
      const done = account.decline();
      me.calls[1]!(ME);
      await settle();
      decline.calls[0]!(undefined);
      expect(await done).toBeUndefined();
      flush();
      expect(account.view()).toEqual({ show: "signedOut" });
      expect(mark.has()).toBe(false);
      untouched();
    }
  });
});

// Every answer, in every order, also when the card has closed and nobody reads it. The save is a
// guest's, or of a profile that is not this parent's.
test("the save stays byte for byte, and only a sign-out or a signed out answer drops the mark", async () => {
  for (const me of ME_ANSWERS) {
    for (const out of SIGN_OUT_ANSWERS) {
      for (const profileId of [null, "p"]) {
        // A joined save asks who the account is before it signs out, so that answer comes first.
        for (const meFirst of profileId === null ? [true, false] : [true]) {
          const it = device({ marked: true, profileId });
          const looked = it.account.look();
          const signedOut = it.account.signOut();
          const answers = [() => it.me.calls[0]!(me), () => it.signOut.calls[0]?.(out)];
          for (const answer of meFirst ? answers : answers.toReversed()) {
            answer();
            await Bun.sleep(0);
          }
          // A joined save without a session asks whether its profile is deleted: it is not.
          it.gone.calls[0]?.(false);
          await Promise.all([looked, signedOut]);
          it.untouched();
          // Without that answer, a joined save does not sign out.
          const sent = profileId === null || me.show === "signedIn";
          // A signed in answer that comes after the sign-out does not bring the mark back.
          const gone = (sent && !out) || (me.show === "signedOut" && profileId === null);
          expect([
            me.show,
            out,
            profileId,
            meFirst,
            it.signOut.calls.length,
            it.mark.has(),
          ]).toEqual([me.show, out, profileId, meFirst, sent ? 1 : 0, !gone]);
        }
      }
    }
  }
});

const uuid = (end: string) =>
  Schema.decodeSync(ProfileId)(`7b0c2f9e-3a52-4c5e-9d7a-1f1f3f2a9b1${end}`);
const [MINE, THEIRS] = [uuid("a"), uuid("b")];

// A parent who agreed, whose account has no star yet.
const owner = (id = MINE): MeAnswer => ({
  show: "signedIn",
  account: {
    email: "ibu@contoh.test",
    consentNeeded: false,
    profile: { id, player: null, results: [] },
  },
});

// Until the store has sent its next request.
const tick = () => Bun.sleep(0);
type Device = ReturnType<typeof device>;
const saved = (it: Device) => it.save.latest();
const cleared = (it: Device) => {
  expect(saved(it)).toMatchObject({ profileId: null, player: null, progress: {} });
  expect(saved(it).settings).toEqual({ timer: true, sound: false, music: false });
};

// Back from Google after "Lanjut", and the last question is on.
async function asked(options: Parameters<typeof device>[0] = { profileId: MINE, marked: true }) {
  const it = device(options);
  const back = it.account.toConfirm({ profileId: MINE, at: Date.now() }, "ok");
  it.me.calls[0]!(owner());
  await tick();
  // Another account's joined save is asked about first, and is not deleted here.
  it.gone.calls[0]?.(false);
  expect(await back).toBe("sure");
  flush();
  expect(it.account.confirming()).toBe(true);
  return it;
}

// Taps "Hapus akun", and waits for the DELETE to leave.
async function tapDelete(it: Device) {
  const done = it.account.deleteAccount();
  await tick();
  return { done };
}

describe("the intent", () => {
  test("is taken once", () => {
    const tab = memory([]);
    const intent = createIntent(() => tab);
    expect(intent.take()).toBeUndefined();
    intent.set(MINE);
    expect(intent.take()).toEqual({ profileId: MINE, at: expect.any(Number) });
    expect(intent.take()).toBeUndefined();
    expect(tab.map.has(INTENT_KEY)).toBe(false);
  });

  test("is not kept in a blocked storage, and nothing throws", () => {
    const blocked = createIntent(() => {
      throw new Error("blocked");
    });
    blocked.set(MINE);
    blocked.remove();
    expect(blocked.take()).toBeUndefined();
  });

  test("Lanjut keeps the profile of the account, and an ordinary sign-in forgets it", async () => {
    const it = device({ profileId: MINE, marked: true });
    const looked = it.account.look();
    it.me.calls[0]!(owner());
    await looked;
    expect(it.account.signInToDelete()).toBeUndefined();
    expect(it.state.left).toBe(1);
    expect(it.intent.take()?.profileId).toBe(MINE);
    it.account.signInToDelete();
    it.account.signIn();
    expect(it.tab.map.has(INTENT_KEY)).toBe(false);
  });

  test("Lanjut without internet goes nowhere, and keeps nothing", () => {
    const it = device({ profileId: MINE, marked: true, online: false });
    expect(it.account.signInToDelete()).toBe("offline");
    expect([it.state.left, it.tab.map.size]).toEqual([0, 0]);
  });
});

describe("the last question", () => {
  afterEach(() => {
    setSystemTime();
  });

  // No question, and so nothing that a tap could delete.
  const noQuestion = async (it: Device) => {
    flush();
    expect(it.account.confirming()).toBe(false);
    expect(await it.account.deleteAccount()).toBe("kept");
    expect(it.remove.calls).toHaveLength(0);
  };

  test("comes only after a good return, for the account that was asked about, and soon", async () => {
    const now = Date.now();
    for (const { result, me, at } of [
      { result: "akun-lain", me: owner(), at: now },
      { result: "batal", me: owner(), at: now },
      { result: "ok", me: owner(THEIRS), at: now },
      { result: "ok", me: { show: "signedOut" }, at: now },
      { result: "ok", me: { show: "unavailable" }, at: now },
      { result: "ok", me: owner(), at: now - 10 * 60_000 - 1000 },
    ] as const) {
      const it = device({ marked: true });
      const back = it.account.toConfirm({ profileId: MINE, at }, result);
      it.me.calls[0]!(me);
      await tick();
      // Without the account that was asked about, "gone" is asked before anything is said.
      it.gone.calls[0]?.(false);
      expect(await back).not.toBe("sure");
      await noQuestion(it);
    }
  });

  test("does not come again for the same return, once it is answered", async () => {
    const it = device({ profileId: MINE, marked: true });
    const intent = { profileId: MINE, at: Date.now() };
    const come = (call: number) => {
      const back = it.account.toConfirm(intent, "ok");
      it.me.calls[call]!(owner());
      return back;
    };
    expect(await come(0)).toBe("sure");
    // The phone was turned: the card comes again, with the question.
    expect(await come(1)).toBe("sure");
    it.account.keep();
    expect(await come(2)).not.toBe("sure");
    await noQuestion(it);
  });

  test("goes with a card that asks no return, as one of a restored page", async () => {
    const it = await asked();
    const looked = it.account.look();
    it.me.calls[1]!(owner());
    await looked;
    await noQuestion(it);
    expect(saved(it).profileId).toBe(MINE);
  });

  test("a card closed while the account is asked gets no question", async () => {
    const it = device({ profileId: MINE, marked: true });
    const back = it.account.toConfirm({ profileId: MINE, at: Date.now() }, "ok");
    it.account.keep();
    it.me.calls[0]!(owner());
    expect(await back).not.toBe("sure");
    await noQuestion(it);
  });

  test("holds every pass until it is answered", async () => {
    // A guest whose stars a pass would join and send.
    const it = await asked({ marked: true });
    expect(await it.account.sync()).toBeUndefined();
    expect([it.put.calls.length, saved(it).profileId]).toEqual([0, null]);
    it.account.keep();
    await tick();
    expect([it.put.calls.length, saved(it).profileId]).toEqual([1, MINE]);
  });

  test("lets a pass on its way end before the account is deleted", async () => {
    const it = device({ marked: true });
    const passing = it.account.sync();
    it.me.calls[0]!(owner());
    await tick();
    expect(it.put.calls).toHaveLength(1);
    const back = it.account.toConfirm({ profileId: MINE, at: Date.now() }, "ok");
    it.me.calls[1]!(owner());
    expect(await back).toBe("sure");
    const { done } = await tapDelete(it);
    expect(it.remove.calls).toHaveLength(0);
    it.put.calls[0]!({ show: "unavailable" });
    await passing;
    await tick();
    it.remove.calls[0]!("deleted");
    expect(await done).toBe("deleted");
    cleared(it);
  });

  test("says once what became of a return, and then nothing more", async () => {
    for (const { result, said } of [
      { result: "akun-lain", said: "keptOther" },
      { result: "batal", said: "kept" },
    ] as const) {
      const it = device({ marked: true });
      const intent = { profileId: MINE, at: Date.now() };
      const back = it.account.toConfirm(intent, result);
      it.me.calls[0]!(owner());
      expect(await back).toBe(said);
      const again = it.account.toConfirm(intent, result);
      it.me.calls[1]!(owner());
      expect(await again).toBeUndefined();
    }
  });
});

describe("Hapus akun", () => {
  afterEach(() => {
    setSystemTime();
  });

  test("one request, which names the profile that the parent was asked about", async () => {
    const it = await asked();
    await tapDelete(it);
    expect(it.named).toEqual([MINE]);
    expect([it.me.calls.length, it.remove.calls.length]).toEqual([1, 1]);
  });

  test("deleted: the joined save, the mark and the damaged copy go", async () => {
    const it = await asked();
    it.storage.setItem("larismanis.save.broken", "{");
    const { done } = await tapDelete(it);
    it.remove.calls[0]!("deleted");
    expect(await done).toBe("deleted");
    flush();
    cleared(it);
    expect([...it.storage.map.keys()]).toEqual([KEY]);
    expect(it.account.view()).toEqual({ show: "signedOut" });
    expect(it.account.confirming()).toBe(false);
    expect(it.account.sending()).toBeUndefined();
  });

  test("deleted: a guest's save and another account's stay as they are", async () => {
    for (const profileId of [null, THEIRS]) {
      const it = await asked({ profileId, marked: true });
      const { done } = await tapDelete(it);
      it.remove.calls[0]!("deleted");
      expect(await done).toBe("deleted");
      expect(saved(it)).toEqual({ ...JSON.parse(stored(profileId)), version: undefined });
      expect(it.mark.has()).toBe(false);
    }
  });

  test("a card that comes again after the deletion is finished, and says nothing", async () => {
    for (const meanwhile of ["on its way", "done"] as const) {
      const it = device({ profileId: MINE, marked: true });
      const intent = { profileId: MINE, at: Date.now() };
      const first = it.account.toConfirm(intent, "ok");
      it.me.calls[0]!(owner());
      await first;
      const { done } = await tapDelete(it);
      // The phone was turned away and back, and a new card asks.
      const second = meanwhile === "on its way" ? it.account.toConfirm(intent, "ok") : undefined;
      it.remove.calls[0]!("deleted");
      await done;
      expect(await (second ?? it.account.toConfirm(intent, "ok"))).toBe("done");
      expect(it.me.calls).toHaveLength(1);
    }
  });

  test("a second tap is the same answer, and closing the card calls nothing back", async () => {
    const it = await asked();
    const { done } = await tapDelete(it);
    const again = it.account.deleteAccount();
    it.account.keep();
    await tick();
    it.remove.calls[0]!("deleted");
    expect([await done, await again]).toEqual(["deleted", "deleted"]);
    expect(it.remove.calls).toHaveLength(1);
    cleared(it);
  });

  test("Keluar during a DELETE sends nothing beside it", async () => {
    const it = await asked();
    const { done } = await tapDelete(it);
    const leaving = it.account.signOut();
    await tick();
    expect([it.put.calls.length, it.signOut.calls.length]).toEqual([0, 0]);
    it.remove.calls[0]!("deleted");
    await done;
    await tick();
    expect([it.put.calls.length, it.signOut.calls.length]).toEqual([0, 1]);
    it.signOut.calls[0]!(undefined);
    await leaving;
    cleared(it);
  });

  test("too old a sign-in, or no word of the DELETE: everything stays", async () => {
    for (const [answer, said, stillAsked] of [
      ["tooOld", "tooOld", false],
      ["unavailable", "unknown", true],
      ["offline", "unknown", true],
    ] as const) {
      const it = await asked();
      const { done } = await tapDelete(it);
      it.remove.calls[0]!(answer);
      expect(await done).toBe(said);
      flush();
      it.untouched();
      expect(it.mark.has()).toBe(true);
      expect(it.account.confirming()).toBe(stillAsked);
    }
  });

  // A DELETE that left, and no word of it.
  const unheard = async () => {
    const it = await asked();
    const { done } = await tapDelete(it);
    it.remove.calls[0]!("offline");
    await done;
    return it;
  };

  test("once a DELETE has left, a stop without the server's word is not 'nothing deleted'", async () => {
    const offline = await unheard();
    offline.state.online = false;
    expect(await offline.account.deleteAccount()).toBe("unknown");
    offline.account.keep();
    expect(offline.account.signInToDelete()).toBe("unknown");

    const old = await unheard();
    setSystemTime(Date.now() + 10 * 60_000 + 1000);
    expect(await old.account.deleteAccount()).toBe("unknown");

    for (const answer of ["signedOut", "notYours"] as const) {
      const it = await unheard();
      const { done } = await tapDelete(it);
      it.remove.calls[1]!(answer);
      await tick();
      it.gone.calls[0]!(undefined);
      await tick();
      it.me.calls[1]?.(owner(THEIRS));
      await tick();
      // The new answer of /api/me asks about the joined save once more.
      it.gone.calls[1]?.(undefined);
      expect(await done).toBe("unknown");
      it.untouched();
    }
  });

  test("after a lost answer, a second tap finds the account gone", async () => {
    const it = await unheard();
    const { done } = await tapDelete(it);
    it.remove.calls[1]!("signedOut");
    await tick();
    it.gone.calls[0]!(true);
    await tick();
    it.me.calls[1]!({ show: "signedOut" });
    expect(await done).toBe("deleted");
    cleared(it);
    expect(it.mark.has()).toBe(false);
  });

  test("no session any more: deleted on a yes, and not deleted only on a no", async () => {
    for (const [yes, said] of [
      [true, "deleted"],
      [false, "signedOut"],
      [undefined, "unknown"],
    ] as const) {
      const it = await asked();
      const { done } = await tapDelete(it);
      it.remove.calls[0]!("signedOut");
      await tick();
      it.gone.calls[0]!(yes);
      await tick();
      it.me.calls[1]?.({ show: "signedOut" });
      expect(await done).toBe(said);
      flush();
      if (yes) {
        cleared(it);
        expect(it.mark.has()).toBe(false);
      } else {
        it.untouched();
        expect(it.mark.has()).toBe(true);
        expect(it.account.view()).toEqual({ show: "ended" });
      }
    }
  });

  test("another parent's session: gone is asked, and then who is signed in", async () => {
    for (const [yes, said] of [
      [true, "deleted"],
      [false, "kept"],
      [undefined, "kept"],
    ] as const) {
      const it = await asked();
      const { done } = await tapDelete(it);
      it.remove.calls[0]!("notYours");
      await tick();
      it.gone.calls[0]!(yes);
      await tick();
      it.me.calls[1]!(owner(THEIRS));
      await tick();
      it.gone.calls[1]?.(yes);
      expect(await done).toBe(said);
      flush();
      // The session that is there stays.
      expect(it.mark.has()).toBe(true);
      expect(it.account.view()).toMatchObject({ show: "signedIn", profileId: THEIRS });
      if (yes) {
        cleared(it);
      } else {
        it.untouched();
      }
    }
  });

  test("without internet, or from a tab that was left open, nothing is asked at all", async () => {
    const offline = await asked();
    offline.state.online = false;
    expect(await offline.account.deleteAccount()).toBe("offline");

    const old = await asked();
    setSystemTime(Date.now() + 10 * 60_000 + 1000);
    expect(await old.account.deleteAccount()).toBe("tooOld");

    for (const it of [offline, old]) {
      expect([it.me.calls.length, it.remove.calls.length]).toEqual([1, 0]);
      it.untouched();
    }
  });
});

describe("a deletion that may have been written", () => {
  test("a return that finds another account asks whether this one went, before any text", async () => {
    for (const { yes, said } of [
      { yes: true, said: "deleted" },
      { yes: false, said: "kept" },
      { yes: undefined, said: "unknown" },
    ] as const) {
      const it = device({ profileId: MINE, marked: true });
      const intent = { profileId: MINE, at: Date.now() };
      const back = it.account.toConfirm(intent, "ok");
      it.me.calls[0]!(owner(THEIRS));
      await tick();
      it.gone.calls[0]!(yes);
      await tick();
      it.me.calls[1]?.(owner(THEIRS));
      expect(await back).toBe(said);
      // On a yes the emptied save takes the account that is signed in.
      expect([saved(it).profileId, Object.keys(saved(it).progress).length > 0]).toEqual(
        yes ? [THEIRS, false] : [MINE, true],
      );
    }
  });

  test("a return without a session asks the same, and a yes drops the joined save", async () => {
    const it = device({ profileId: MINE, marked: true });
    const found = it.account.deletedSince({ profileId: MINE, at: Date.now() });
    it.gone.calls[0]!(true);
    await tick();
    it.me.calls[0]!({ show: "signedOut" });
    expect(await found).toBe("deleted");
    cleared(it);
  });

  test("after a lost answer, Jangan hapus asks who is signed in at once", async () => {
    const it = await asked();
    const { done } = await tapDelete(it);
    it.remove.calls[0]!("offline");
    expect(await done).toBe("unknown");
    it.account.keep();
    expect(it.me.calls).toHaveLength(2);
  });

  test("a card closed while the DELETE is on its way: no answer still ends the question", async () => {
    const it = await asked();
    const { done } = await tapDelete(it);
    it.account.keep();
    it.remove.calls[0]!("offline");
    expect(await done).toBe("unknown");
    await tick();
    flush();
    expect(it.account.confirming()).toBe(false);
    // The sending goes on.
    it.me.calls[1]!(owner());
    await tick();
    expect(it.put.calls).toHaveLength(1);
  });

  test("another parent from another tab ends the question of a turned card", async () => {
    const it = device({ profileId: MINE, marked: true });
    const intent = { profileId: MINE, at: Date.now() };
    const first = it.account.toConfirm(intent, "ok");
    it.me.calls[0]!(owner());
    expect(await first).toBe("sure");
    const turned = it.account.toConfirm(intent, "ok");
    it.me.calls[1]!(owner(THEIRS));
    await tick();
    it.gone.calls[0]!(false);
    expect(await turned).toBe("kept");
    flush();
    expect(it.account.confirming()).toBe(false);
  });
});

describe("was the account deleted on another phone", () => {
  // A joined save, whose session has ended.
  const ended = async (yes: boolean | undefined) => {
    const it = device({ profileId: MINE, marked: true });
    const passing = it.account.sync();
    it.me.calls[0]!({ show: "signedOut" });
    await tick();
    it.gone.calls[0]!(yes);
    await tick();
    it.me.calls[1]?.({ show: "signedOut" });
    await passing;
    flush();
    return it;
  };

  test("a yes clears the save, and then the mark", async () => {
    const it = await ended(true);
    cleared(it);
    expect(it.mark.has()).toBe(false);
    expect(it.account.view()).toEqual({ show: "signedOut" });
  });

  test("the mark stays when another tab signed in while it was asked", async () => {
    const it = device({ profileId: MINE, marked: true });
    const passing = it.account.sync();
    it.me.calls[0]!({ show: "signedOut" });
    await tick();
    it.mark.set();
    it.gone.calls[0]!(true);
    await tick();
    it.me.calls[1]!(owner(THEIRS));
    await passing;
    flush();
    cleared(it);
    expect(it.mark.has()).toBe(true);
    expect(it.account.view()).toMatchObject({ show: "signedIn", profileId: THEIRS });
  });

  // No, an error, a limit and a lost connection.
  test("anything else keeps everything, and asks again at the next trigger only", async () => {
    for (const answer of [false, undefined]) {
      const it = await ended(answer);
      it.untouched();
      expect(it.mark.has()).toBe(true);
      expect(it.account.view()).toEqual({ show: "ended" });
      await tick();
      expect([it.me.calls.length, it.gone.calls.length]).toEqual([1, 1]);
      const next = it.account.sync();
      it.me.calls[1]!({ show: "signedOut" });
      await tick();
      it.gone.calls[1]!(false);
      await next;
      expect(it.gone.calls).toHaveLength(2);
    }
  });

  test("a guest and a lost connection ask nothing about the profile", async () => {
    for (const [options, me] of [
      [{ marked: true }, { show: "signedOut" }],
      [{ profileId: MINE, marked: true }, { show: "offline" }],
      [{ profileId: MINE, marked: true }, { show: "unavailable" }],
    ] as const) {
      const it = device(options);
      const passing = it.account.sync();
      it.me.calls[0]!(me);
      await passing;
      expect(it.gone.calls).toHaveLength(0);
      it.untouched();
    }
  });

  test("a refused PUT of a joined save clears it on a yes, and the session stays", async () => {
    const it = device({ profileId: MINE, marked: true });
    const passing = it.account.sync();
    it.me.calls[0]!(owner());
    await tick();
    it.put.calls[0]!({ show: "notYours" });
    await tick();
    it.gone.calls[0]!(true);
    await tick();
    it.me.calls[1]!(owner(THEIRS));
    await passing;
    cleared(it);
    expect(it.mark.has()).toBe(true);
  });

  test("another account's save: asked before its question, once for each answer", async () => {
    for (const yes of [true, false, undefined]) {
      const it = device({ profileId: THEIRS, marked: true });
      const passing = it.account.sync();
      it.me.calls[0]!(owner());
      await tick();
      flush();
      expect(it.account.question()).toBeUndefined();
      expect(it.gone.calls).toHaveLength(1);
      it.gone.calls[0]!(yes);
      await tick();
      // With a yes it goes on as a phone without stars: it takes the account.
      await passing;
      flush();
      if (yes) {
        expect(saved(it)).toMatchObject({ profileId: MINE, progress: {} });
        expect(it.account.question()).toBeUndefined();
      } else {
        it.untouched();
        expect(it.account.question()).toEqual({ from: "other", here: 3, there: 0 });
        // A pass for such a save asks who the account is anew, and each answer asks gone once.
        const next = it.account.sync();
        expect([it.me.calls.length, it.gone.calls.length]).toEqual([2, 1]);
        it.me.calls[1]!(owner());
        await tick();
        expect(it.gone.calls).toHaveLength(2);
        it.gone.calls[1]!(yes);
        await next;
        expect(it.gone.calls).toHaveLength(2);
      }
    }
  });
});

describe("the first PUT of a guest", () => {
  // The join of a guest, and the first PUT answered.
  const sending = async (answer: SaveAnswer) => {
    const it = device({ marked: true });
    const passing = it.account.sync();
    it.me.calls[0]!(owner());
    await tick();
    expect(saved(it)).toMatchObject({ profileId: MINE, playerToSend: true });
    it.put.calls[0]!(answer);
    await tick();
    it.gone.calls[0]?.(false);
    await passing;
    return it;
  };

  // The next pass of that visit finds no session, and gone says that the account is deleted.
  const thenDeleted = async (it: Device) => {
    const calls = { me: it.me.calls.length, gone: it.gone.calls.length };
    const passing = it.account.look();
    it.me.calls[calls.me]!({ show: "signedOut" });
    await passing;
    const next = it.account.sync();
    await tick();
    it.me.calls[calls.me + 1]?.({ show: "signedOut" });
    await tick();
    it.gone.calls[calls.gone]!(true);
    await tick();
    it.me.calls.at(-1)!({ show: "signedOut" });
    await next;
  };

  test("refused in so many words: the join stays, so that the next parent is asked", async () => {
    for (const show of ["signedOut", "noConsent", "notYours"] as const) {
      const it = await sending({ show });
      expect(saved(it)).toMatchObject({ profileId: MINE, playerToSend: true });
    }
  });

  test("taken back instead of cleared, when the account is gone and nothing was written", async () => {
    const it = await sending({ show: "signedOut" });
    await thenDeleted(it);
    expect(saved(it).profileId).toBeNull();
    expect(saved(it).playerToSend).toBeUndefined();
    expect(saved(it).player).toBe("tala");
    expect(Object.keys(saved(it).progress)).toEqual(["1-1"]);
  });

  test("cleared when it may have been written, or the stars are not those that it joined", async () => {
    for (const show of ["offline", "unavailable"] as const) {
      const lost = await sending({ show });
      await thenDeleted(lost);
      cleared(lost);
    }

    const played = await sending({ show: "signedOut" });
    played.save.finishShift("1-2", { served: 5, wrongFirstTries: 0, stars: 3, gold: false });
    await thenDeleted(played);
    cleared(played);

    // Another tab sent the choice that waited.
    const other = await sending({ show: "signedOut" });
    const { version, ...data } = JSON.parse(other.storage.map.get(KEY)!);
    other.storage.setItem(KEY, JSON.stringify({ version, ...data, playerToSend: undefined }));
    await thenDeleted(other);
    cleared(other);
  });
});
