// What this device knows of the parent's account, what the answers of the API change in it, and what
// goes between the save and the account (system design, section 5).
import { starsOf } from "@laris/game/progress";
import type { Cloud, Profile, SignInResult } from "@laris/protocol/api";
import type { ProfileId } from "@laris/protocol/ids";
import { createSignal } from "solid-js";
import type { SaveData } from "../save/check";
import { sameStars } from "../save/save";
import type { createSave } from "../save/save";
import type { Account, AccountApi, Trouble } from "./client";
import { joinOf, toSend } from "./join";
import type { Mark } from "./mark";

// Who is signed in, which the card shows.
export type Known =
  | { readonly show: "signedOut" }
  // The parent of a joined save has to sign in again.
  | { readonly show: "ended" }
  | { readonly show: "signedIn"; readonly email: string; readonly consentNeeded: boolean };

export type View = Known | { readonly show: Trouble };

// What came of an answer on the card, if the parent has to hear of it. "newer": the consent text of
// this build is out of date.
export type Answered = Trouble | "newer" | undefined;

// The answers of the card: to the consent text, and to whose stars they are.
export type Sending = "agree" | "decline" | "combine" | "account";

// Whose stars these are, which only the parent can say: the stars on each side. "other": the save
// came from another account.
export type Question = {
  readonly from: "guest" | "other";
  readonly here: number;
  readonly there: number;
};

type Device = {
  readonly mark: Mark;
  readonly save: Pick<ReturnType<typeof createSave>, "latest" | "join" | "replace" | "clearChild">;
  readonly online: () => boolean;
  // To Google, as a whole page.
  readonly leave: () => void;
  // There is a question now, or there is none. The card may come by itself for it.
  readonly askWhose: (asked: boolean) => void;
};

// What stopped a pass, if anything did.
type Stopped = Trouble | "signedOut" | "noConsent" | "notYours" | undefined;

const cloudOf = (profileId: ProfileId, { player, results }: typeof Cloud.Type) => ({
  profileId,
  player,
  progress: Object.fromEntries(results.map(({ stageId, ...best }) => [stageId, best])),
});

// A save and an account that a question is about.
type Sides = { readonly data: SaveData; readonly account: ReturnType<typeof cloudOf> };

// Whether both are still what a question showed.
const same = (a: Sides, b: Sides) =>
  a.data.profileId === b.data.profileId &&
  a.account.profileId === b.account.profileId &&
  sameStars(a.data.progress, b.data.progress) &&
  sameStars(a.account.progress, b.account.progress);

const signedIn = ({ email, consentNeeded }: Account): Known => ({
  show: "signedIn",
  email,
  consentNeeded,
});

export function createAccount(api: AccountApi, device: Device) {
  // A sign-in tap, a sign-out or an answer to the consent text makes an answer of /api/me that was
  // asked for before it out of date.
  let changes = 0;
  let looking: Promise<View> | undefined;
  let leaving: Promise<Trouble | undefined> | undefined;
  let answering: Promise<Answered> | undefined;
  const [question, setQuestion] = createSignal<Question>();
  // What the question shows: an answer counts for this only.
  let shown: Sides | undefined;
  const [view, setView] = createSignal<Known>();
  // Memory too: a signal read is stale until Solid flushes.
  let known: Known | undefined;
  // The account's profile as it last answered in this visit, and whether no pass has used that yet.
  let cloud: ReturnType<typeof cloudOf> | undefined;
  let news = false;
  // A profile that the Worker refused. Nothing more is sent to it in this visit.
  let refused: ProfileId | undefined;
  // How many PUTs were answered. An /api/me asked before one of them is older than its answer.
  let stored = 0;
  let syncing: Promise<Stopped> | undefined;
  let again = false;
  // The parent's answer on its way, which a card that is opened again shows too.
  const [sending, setSending] = createSignal<Sending>();

  const profileId = () => device.save.latest().profileId;
  const signedOut = (): Known => ({ show: profileId() === null ? "signedOut" : "ended" });
  const heard = (profile: typeof Profile.Type | null) => {
    cloud = profile ? cloudOf(profile.id, profile) : undefined;
    news = true;
  };
  // Sets the question, or takes it away. The same sides keep the same question, so that a card does
  // not start over.
  const weigh = (next?: Sides) => {
    if (next && shown && same(next, shown)) {
      return;
    }
    shown = next;
    setQuestion(
      next && {
        from: next.data.profileId === null ? "guest" : "other",
        here: starsOf(next.data.progress),
        there: starsOf(next.account.progress),
      },
    );
    device.askWhose(next !== undefined);
  };
  // A trouble is not kept: it says nothing about who is signed in.
  const know = (next: Known) => {
    if (next.show !== "signedIn") {
      cloud = undefined;
    }
    // Only a parent who is signed in and agreed can answer.
    if (next.show !== "signedIn" || next.consentNeeded) {
      weigh();
    }
    known = next;
    setView(next);
    return next;
  };
  // The server says that there is no session.
  const lost = () => {
    // With a profile the mark stays, so that the game asks again (database design).
    if (profileId() === null) {
      device.mark.remove();
    }
    return know(signedOut());
  };
  // This device has ended its session.
  const signedOutHere = () => {
    changes++;
    device.mark.remove();
    know({ show: "signedOut" });
  };

  const ask = async (): Promise<View> => {
    const before = changes;
    const storedBefore = stored;
    const markedBefore = device.mark.has();
    const found = await api.me();
    // Gone meanwhile: another tab signed out, and this answer must not bring the save back. Also for
    // an overtaken answer, as the pass that waits for it goes on.
    if (markedBefore && !device.mark.has()) {
      return know(signedOut());
    }
    if (before !== changes) {
      return known ?? signedOut();
    }
    if (found.show === "signedIn") {
      // Again, for a browser that lost the mark or cannot store it.
      device.mark.set();
      // An older answer still says who is signed in, but not what that account has now.
      if (stored === storedBefore || found.account.profile?.id !== cloud?.profileId) {
        heard(found.account.profile);
      }
      return know(signedIn(found.account));
    }
    return found.show === "signedOut" ? lost() : found;
  };

  // One question at a time, for the card and for a pass.
  const lookUp = () => (looking ??= ask().finally(() => (looking = undefined)));
  const unagreed = () => known?.show === "signedIn" && known.consentNeeded;

  // One round of "Send stars to the account": asks who the account is if need be, and then sends or
  // takes what the table says.
  const pass = async (): Promise<Stopped> => {
    if (!device.online()) {
      return "offline";
    }
    let data = device.save.latest();
    if (data.profileId === null && !device.mark.has()) {
      weigh();
      return undefined;
    }
    // A join never goes by an old answer, as stars may have reached the account since.
    if (!cloud || unagreed() || (data.profileId !== cloud.profileId && !news)) {
      const seen = await lookUp();
      if (seen.show !== "signedIn") {
        return seen.show === "offline" || seen.show === "unavailable" ? seen.show : "signedOut";
      }
      data = device.save.latest();
    }
    const account = cloud;
    // None until the parent agrees.
    if (!account) {
      weigh();
      return undefined;
    }
    const fresh = news;
    news = false;
    const join = joinOf(data, account);
    if (unagreed()) {
      return join === "send" ? "noConsent" : undefined;
    }
    weigh(join === "ask" ? { data, account } : undefined);
    // Only a new answer: an old one could bring back a choice that has changed since.
    if (join === "take" && fresh) {
      device.save.join(data, account);
    }
    if (join !== "send") {
      return undefined;
    }
    if (account.profileId === refused) {
      return "notYours";
    }
    // Joined before the request: after a lost answer, these stars are this account's and no guest's.
    if (data.profileId === null) {
      device.save.join(data, account);
      data = device.save.latest();
      // Another tab cleared the save or joined it elsewhere just now, so the join was refused.
      if (data.profileId !== account.profileId) {
        return undefined;
      }
    }
    const sent = await api.save(account.profileId, toSend(data, account));
    if (sent.show === "saved") {
      stored++;
      cloud = cloudOf(account.profileId, sent.cloud);
      device.save.join(data, cloud);
      return undefined;
    }
    if (sent.show === "signedOut") {
      lost();
    } else if (sent.show === "noConsent" && known?.show === "signedIn") {
      know({ ...known, consentNeeded: true });
    } else if (sent.show === "notYours") {
      refused = account.profileId;
    }
    return sent.show;
  };
  const passes = async () => {
    try {
      let stopped: Stopped;
      do {
        again = false;
        stopped = await pass();
      } while (again);
      return stopped;
    } finally {
      syncing = undefined;
    }
  };
  // One run at a time. A call during one makes one more pass afterwards.
  const run = () => {
    again = syncing !== undefined;
    syncing ??= passes();
    return syncing;
  };
  // Never beside a sign-out, which sends by itself.
  const sync = (): Promise<Stopped> => (leaving ? leaving.then(sync) : run());
  // After an answer that a card asked for.
  const follow = () => {
    if (cloud && !unagreed()) {
      void sync();
    }
  };

  // "Keluar": sends what is not sent, signs out, and then clears a save that the account has all of.
  const leave = async (): Promise<Trouble | undefined> => {
    // The answer of a request on its way may join the save.
    if (syncing) {
      await syncing;
    }
    // Only a joined save is sent and cleared.
    while (profileId() !== null) {
      const stopped = await run();
      if (stopped === "offline" || stopped === "unavailable") {
        return stopped;
      }
      // Without a session or the consent, the parent and the save stay as they are.
      if (stopped === "signedOut" || stopped === "noConsent") {
        return undefined;
      }
      const data = device.save.latest();
      // Again while the account lacks something, such as a star from another tab.
      if (
        stopped === "notYours" ||
        data.profileId !== cloud?.profileId ||
        joinOf(data, cloud) !== "send"
      ) {
        break;
      }
    }
    const trouble = await api.signOut();
    if (trouble) {
      return trouble;
    }
    const account = cloud;
    signedOutHere();
    if (account) {
      device.save.clearChild(account);
    }
    // A save that was not cleared waits for its parent.
    if (profileId() !== null) {
      know({ show: "ended" });
    }
    return undefined;
  };

  // What the server has now. An earlier question on its way will say what is out of date.
  const askAnew = () => {
    changes++;
    return ask();
  };

  // One answer at a time. The buttons are off meanwhile.
  const answer = (which: Sending, send: () => Promise<Answered>) => {
    if (!device.online()) {
      return Promise.resolve<Answered>("offline");
    }
    if (!answering) {
      setSending(which);
      answering = send().finally(() => {
        answering = undefined;
        setSending(undefined);
      });
    }
    return answering;
  };

  // An answer to whose stars they are. It counts only for what the question showed, so the server is
  // asked who the account is first. Then a pass sends, or asks with the new numbers.
  const choose = (which: "combine" | "account", apply: (sides: Sides) => void) =>
    answer(which, async () => {
      const asked = shown;
      if (!asked) {
        return undefined;
      }
      const looked = askAnew();
      const before = changes;
      const now = await looked;
      if (now.show === "offline" || now.show === "unavailable") {
        return now.show;
      }
      // Not after a tap on sign in or a sign-out that came meanwhile.
      if (before === changes && !leaving && cloud && !unagreed()) {
        const sides = { data: device.save.latest(), account: cloud };
        if (same(asked, sides)) {
          apply(sides);
          weigh();
        }
      }
      void sync();
      return undefined;
    });

  return {
    // For a screen, which follows it.
    view,
    question,
    sending,
    sync,
    // Asks the server only when there may be a session. A second call waits for the first.
    async look(returned?: SignInResult): Promise<View> {
      // Who is signed in is only known once a sign-out or an answer on its way is done.
      if (leaving) {
        await leaving;
      }
      if (answering) {
        await answering;
      }
      if (!device.online()) {
        return { show: "offline" };
      }
      // Right after Google there is a session, also where the mark could not be stored.
      const justSignedIn = returned === "ok" || returned === "akun-lain";
      if (!justSignedIn && !device.mark.has() && profileId() === null) {
        return know(signedOut());
      }
      const seen = await lookUp();
      follow();
      return seen;
    },
    // False without internet, where leaving would end on the browser's own error page.
    signIn() {
      if (!device.online()) {
        return false;
      }
      changes++;
      device.mark.set();
      device.leave();
      return true;
    },
    // What stopped it, and then the parent stays signed in.
    signOut() {
      leaving ??= leave().finally(() => (leaving = undefined));
      return leaving;
    },
    // "Setuju".
    agree: () =>
      answer("agree", async () => {
        const sent = await api.agree();
        if (sent.show === "agreed" && known?.show === "signedIn") {
          heard(sent.profile);
          know(signedIn({ email: known.email, consentNeeded: false, profile: sent.profile }));
        } else if (sent.show === "signedOut") {
          lost();
        }
        // Also after trouble: a yes that seemed to fail may be written. And another tab may have
        // signed in as another parent.
        const now = await askAnew();
        follow();
        if (sent.show === "agreed" || sent.show === "signedOut") {
          return undefined;
        }
        const settled =
          now.show === "signedOut" ||
          now.show === "ended" ||
          (now.show === "signedIn" && !now.consentNeeded);
        return settled ? undefined : sent.show;
      }),
    // "Tidak setuju". The save stays as it is.
    decline: () =>
      answer("decline", async () => {
        // A parent who agreed is not declined: the server would keep the account without a word.
        const now = await askAnew();
        // No pass follows this answer, so a later join asks again.
        news = false;
        if (now.show === "offline" || now.show === "unavailable") {
          return now.show;
        }
        if (now.show === "signedIn" && !now.consentNeeded) {
          return undefined;
        }
        const trouble = await api.decline();
        if (!trouble) {
          signedOutHere();
        }
        return trouble;
      }),
    // "Gabungkan". Joined here first, so that after a lost answer the stars are this account's.
    combine: () => choose("combine", ({ data, account }) => device.save.join(data, account)),
    // "Pakai akun", after its second yes.
    useAccount: () => choose("account", ({ data, account }) => device.save.replace(data, account)),
  };
}

export type AccountStore = ReturnType<typeof createAccount>;
