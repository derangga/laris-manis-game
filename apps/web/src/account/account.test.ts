import { ProfileId } from "@laris/protocol/ids";
import { describe, expect, test } from "bun:test";
import * as Schema from "effect/Schema";
import { flush } from "solid-js";
import { createSave, KEY } from "../save/save";
import { createAccount } from "./account";
import type { AgreeAnswer, MeAnswer, SaveAnswer, Trouble } from "./client";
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
  const state = { online, left: 0 };
  const account = createAccount(
    { me: me.ask, save: put.ask, signOut: signOut.ask, agree: agree.ask, decline: decline.ask },
    {
      mark,
      save,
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
  return { account, mark, storage, me, signOut, agree, decline, state, untouched };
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
    expect(account.view()).toEqual(agreedView);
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
