import { describe, expect, test } from "bun:test";
import { flush } from "solid-js";
import { createSave, KEY } from "../save/save";
import { createAccount } from "./account";
import type { MeAnswer, Trouble } from "./client";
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
  const state = { online, left: 0 };
  const account = createAccount(
    { me: me.ask, signOut: signOut.ask },
    {
      mark,
      profileId: () => save.state().data.profileId,
      online: () => state.online,
      leave: () => {
        state.left++;
      },
    },
  );
  const untouched = () => {
    expect(storage.map.get(KEY)).toBe(stored(profileId));
    expect([...storage.map.keys()].filter((key) => key !== ACCOUNT_KEY)).toEqual([KEY]);
  };
  return { account, mark, storage, me, signOut, state, untouched };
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

// Every answer, in every order, also when the card has closed and nobody reads it.
test("the save stays byte for byte, and only a sign-out or a signed out answer drops the mark", async () => {
  for (const me of ME_ANSWERS) {
    for (const out of SIGN_OUT_ANSWERS) {
      for (const profileId of [null, "p"]) {
        for (const meFirst of [true, false]) {
          const it = device({ marked: true, profileId });
          const looked = it.account.look();
          const signedOut = it.account.signOut();
          const answers = [() => it.me.calls[0]!(me), () => it.signOut.calls[0]!(out)];
          for (const answer of meFirst ? answers : answers.toReversed()) {
            answer();
            await Bun.sleep(0);
          }
          await Promise.all([looked, signedOut]);
          it.untouched();
          // A signed in answer that comes after the sign-out does not bring the mark back.
          const gone = !out || (me.show === "signedOut" && profileId === null);
          expect([me.show, out, profileId, meFirst, it.mark.has()]).toEqual([
            me.show,
            out,
            profileId,
            meFirst,
            !gone,
          ]);
        }
      }
    }
  }
});
