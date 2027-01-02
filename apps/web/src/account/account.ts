// What this device knows of the parent's account, what the answers of the API change in it, what
// goes between the save and the account, and the deletion of the account (system design, section 5).
import { starsOf } from "@laris/game/progress";
import type { Cloud, Profile, SignInResult } from "@laris/protocol/api";
import type { ProfileId } from "@laris/protocol/ids";
import { createSignal } from "solid-js";
import type { SaveData } from "../save/check";
import { sameStars } from "../save/save";
import type { createSave } from "../save/save";
import type { Account, AccountApi, Trouble } from "./client";
import type { createIntent, Intent } from "./intent";
import { joinOf, toSend } from "./join";
import type { Mark } from "./mark";

// Who is signed in, which the card shows.
export type Known =
  | { readonly show: "signedOut" }
  // The parent of a joined save has to sign in again.
  | { readonly show: "ended" }
  | {
      readonly show: "signedIn";
      readonly email: string;
      readonly consentNeeded: boolean;
      // None until the parent agreed once.
      readonly profileId?: ProfileId | undefined;
    };

export type View = Known | { readonly show: Trouble };

// What came of "Hapus akun" on the last question. "unknown": the connection went before the server
// said anything. "kept": the account is not the one that the question was about.
export type Deletion = "deleted" | "tooOld" | "signedOut" | "kept" | "unknown" | Trouble;

// What the card does with a return from "Lanjut". "sure": the last question is on. "deleted": tell,
// and close. "done": close, as it was told before. Else what to tell, once, if anything.
export type Back =
  | "sure"
  | "deleted"
  | "done"
  | "kept"
  | "unknown"
  | "keptOther"
  | "keptOffline"
  | "keptStuck"
  | Trouble
  | undefined;

// What came of an answer on the card, if the parent has to hear of it. "newer": the consent text of
// this build is out of date.
export type Answered = Deletion | "newer" | undefined;

// The answers of the card: to the consent text, to whose stars they are, and to the last question
// before a deletion.
export type Sending = "agree" | "decline" | "combine" | "account" | "delete";

// As long as the Worker takes a sign-in for a deletion.
const DELETE_WITHIN_MS = 10 * 60 * 1000;

// Whose stars these are, which only the parent can say: the stars on each side. "other": the save
// came from another account.
export type Question = {
  readonly from: "guest" | "other";
  readonly here: number;
  readonly there: number;
};

type Device = {
  readonly mark: Mark;
  readonly save: Pick<
    ReturnType<typeof createSave>,
    | "latest"
    | "join"
    | "countPut"
    | "uncountPut"
    | "unjoin"
    | "replace"
    | "clearChild"
    | "clearDeleted"
  >;
  readonly intent: Pick<ReturnType<typeof createIntent>, "set" | "remove">;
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

const signedIn = ({ email, consentNeeded, profile }: Account): Known => ({
  show: "signedIn",
  email,
  consentNeeded,
  profileId: profile?.id,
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
  // The clears of the save when that news was asked for.
  let heardClears: SaveData["clears"];
  // The answer that "gone" was asked for, about another account's save.
  let checked: typeof cloud;
  // A profile that the Worker refused. Nothing more is sent to it in this visit.
  let refused: ProfileId | undefined;
  // How many PUTs were answered. An /api/me asked before one of them is older than its answer.
  let stored = 0;
  let syncing: Promise<Stopped> | undefined;
  let again = false;
  // The parent's answer on its way, which a card that is opened again shows too.
  const [sending, setSending] = createSignal<Sending>();
  // The account that the parent came back from Google to delete. Nothing is sent while it is set.
  let doomed: Intent | undefined;
  // The last return that was dealt with, and the one whose account is deleted.
  let returned: Intent | undefined;
  let finished: Intent | undefined;
  // The last question before the deletion is on. Memory too, as above.
  const [confirming, setConfirming] = createSignal(false);
  let sure = false;
  const setSure = (on: boolean) => {
    sure = on;
    setConfirming(on);
  };
  const disarm = () => {
    doomed = undefined;
    setSure(false);
  };
  // A DELETE left and no word came of it. Until one does, nothing may be called not deleted.
  let unheard = false;
  const stopped = <T>(said: T) => (unheard ? "unknown" : said);
  // The join of a guest's save that this visit made.
  let joined: SaveData | undefined;
  // The account of a joined save is deleted. A join that never reached it is taken back instead of
  // clearing, so that stars which no account had stay.
  const drop = (id: string) => {
    const data = device.save.latest();
    // Still as the join left it, with no clear since and no PUT that may have been written. The stars
    // too, as they may have come from the account without a PUT.
    if (
      joined?.profileId === id &&
      data.profileId === id &&
      data.clears === joined.clears &&
      !data.puts &&
      data.playerToSend === joined.playerToSend &&
      sameStars(data.progress, joined.progress)
    ) {
      device.save.unjoin(id);
    } else {
      device.save.clearDeleted(id);
    }
    joined = undefined;
    // Its last answer must not bring the stars back, also when no newer one comes.
    if (cloud?.profileId === id) {
      cloud = undefined;
    }
  };

  const profileId = () => device.save.latest().profileId;
  const signedOut = (): Known => ({ show: profileId() === null ? "signedOut" : "ended" });
  const heard = (profile: typeof Profile.Type | null, clears: SaveData["clears"]) => {
    cloud = profile ? cloudOf(profile.id, profile) : undefined;
    news = true;
    heardClears = clears;
  };
  // An answer from before the last clear is no news: it would bring back what was cleared.
  const newsFor = (data: SaveData) => news && heardClears === data.clears;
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
    const { clears } = device.save.latest();
    const found = await api.me();
    // Gone meanwhile: another tab signed out, and this answer must not bring the save back. Also for
    // an overtaken answer, as the pass that waits for it goes on.
    if (markedBefore && !device.mark.has()) {
      return know(signedOut());
    }
    if (before !== changes) {
      return known ?? signedOut();
    }
    // Cleared meanwhile, where the mark may well be there: what it says is too old, so ask again.
    const said = found.show === "signedIn" || found.show === "signedOut";
    if (said && device.save.latest().clears !== clears) {
      return ask();
    }
    if (found.show === "signedIn") {
      // Again, for a browser that lost the mark or cannot store it.
      device.mark.set();
      // An older answer still says who is signed in, but not what that account has now.
      if (stored === storedBefore || found.account.profile?.id !== cloud?.profileId) {
        heard(found.account.profile, clears);
      }
      return know(signedIn(found.account));
    }
    return found.show === "signedOut" ? lost() : found;
  };

  // One question at a time, for the card and for a pass.
  const lookUp = () => (looking ??= ask().finally(() => (looking = undefined)));
  // What the server has now. An earlier question on its way will say what is out of date.
  const askAnew = () => {
    changes++;
    return ask();
  };

  // The session ended, or the server refused it. Only a clear yes says that the account is deleted.
  // Its joined save goes then, and the mark only if an /api/me asked afterwards finds no session, as
  // another tab may have signed in meanwhile.
  const askGone = async (id: string | null) => {
    if (id === null) {
      return false;
    }
    const gone = await api.gone(id);
    if (gone) {
      drop(id);
      // The card no longer waits for this parent to sign in again.
      if (known?.show === "ended") {
        know({ show: "signedOut" });
      }
      await askAnew();
    }
    return gone;
  };

  const unagreed = () => known?.show === "signedIn" && known.consentNeeded;

  // One round of "Send stars to the account": asks who the account is if need be, and then sends or
  // takes what the table says.
  const pass = async (): Promise<Stopped> => {
    if (!device.online()) {
      // What was heard is old by the time the internet returns, and no join goes by it.
      news = false;
      return "offline";
    }
    let data = device.save.latest();
    if (data.profileId === null && !device.mark.has()) {
      weigh();
      return undefined;
    }
    // A join never goes by an old answer, as stars may have reached the account since.
    if (!cloud || unagreed() || (data.profileId !== cloud.profileId && !newsFor(data))) {
      const seen = await lookUp();
      if (seen.show !== "signedIn") {
        if (seen.show === "offline" || seen.show === "unavailable") {
          return seen.show;
        }
        await askGone(profileId());
        return "signedOut";
      }
      data = device.save.latest();
    }
    const account = cloud;
    // None until the parent agrees.
    if (!account) {
      weigh();
      return undefined;
    }
    // A save of a deleted account goes before it would be asked about as another account's. Asked
    // once for each answer of the account, and the pass starts over, as time has passed.
    if (
      !unagreed() &&
      account !== checked &&
      data.profileId !== null &&
      data.profileId !== account.profileId
    ) {
      checked = account;
      if (await api.gone(data.profileId)) {
        // This clear is of another account than the one that answered, so its answer stays news.
        const current = device.save.latest().clears === heardClears;
        drop(data.profileId);
        if (current) {
          heardClears = device.save.latest().clears;
        }
      }
      again = true;
      return undefined;
    }
    const fresh = newsFor(data);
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
    const first = data.profileId === null;
    if (first) {
      // Without the account's stars, which come with the answer, so that the join can be taken back.
      device.save.join(data, { ...account, progress: {} });
      data = device.save.latest();
      // Another tab cleared the save or joined it elsewhere just now, so the join was refused.
      if (data.profileId !== account.profileId) {
        return undefined;
      }
      joined = data;
    }
    device.save.countPut();
    const sent = await api.save(account.profileId, toSend(data, account));
    // Cleared meanwhile: the answer is about a save that is gone.
    if (device.save.latest().clears !== data.clears) {
      return undefined;
    }
    if (sent.show === "signedOut" || sent.show === "noConsent" || sent.show === "notYours") {
      // Refused in so many words, so it wrote nothing.
      device.save.uncountPut();
    }
    if (sent.show === "saved") {
      stored++;
      cloud = cloudOf(account.profileId, sent.cloud);
      device.save.join(data, cloud);
      return undefined;
    }
    if (sent.show === "signedOut") {
      lost();
      await askGone(profileId());
    } else if (sent.show === "noConsent" && known?.show === "signedIn") {
      know({ ...known, consentNeeded: true });
    } else if (sent.show === "notYours") {
      refused = account.profileId;
      await askGone(profileId());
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
  // Never beside a sign-out, which sends by itself, and not while a deletion is asked about.
  const sync = (): Promise<Stopped> => {
    if (doomed) {
      return Promise.resolve(undefined);
    }
    return leaving ? leaving.then(sync) : run();
  };
  // After an answer that a card asked for.
  const follow = () => {
    if (cloud && !unagreed()) {
      void sync();
    }
  };

  // "Keluar": sends what is not sent, signs out, and then clears a save that the account has all of.
  const leave = async (): Promise<Trouble | undefined> => {
    // No pass beside a DELETE.
    if (answering) {
      await answering;
    }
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

  // One answer at a time. The buttons are off meanwhile.
  const answer = (which: Sending, send: () => Promise<Answered>) => {
    if (!device.online()) {
      return Promise.resolve<Answered>(which === "delete" ? stopped("offline") : "offline");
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

  // "Jangan hapus", or the card is closed. What is on its way is not called back: the question ends
  // once it is answered.
  const keep = () => {
    const asked = doomed;
    const end = () => {
      if (asked && doomed === asked) {
        disarm();
        // After a DELETE without a word the card is out of date, so the account is asked at once.
        if (unheard) {
          void sync();
        } else {
          follow();
        }
      }
    };
    if (answering) {
      void answering.then(end);
    } else {
      end();
    }
  };

  // Asked before any text that says that nothing was deleted: an earlier try whose answer was lost,
  // or another phone, may have deleted the account.
  const deletedSince = async (asked: Intent) => {
    const gone = await askGone(asked.profileId);
    unheard = gone === undefined;
    if (gone) {
      finished = asked;
      return "deleted";
    }
    return gone === undefined ? "unknown" : undefined;
  };

  const look = async (result?: SignInResult): Promise<View> => {
    // Who is signed in is only known once a sign-out or an answer on its way is done.
    if (leaving) {
      await leaving;
    }
    if (answering) {
      await answering;
    }
    // Only a return from Google has a last question, also on a page that came back.
    if (result === undefined) {
      keep();
    }
    if (!device.online()) {
      return { show: "offline" };
    }
    // Right after Google there is a session, also where the mark could not be stored.
    const justSignedIn = result === "ok" || result === "akun-lain";
    if (!justSignedIn && !device.mark.has() && profileId() === null) {
      return know(signedOut());
    }
    const seen = await lookUp();
    follow();
    return seen;
  };

  // The only way to the DELETE: a tap on the last question. One request, which names the profile.
  const erase = async (): Promise<Answered> => {
    const asked = doomed;
    if (!asked) {
      return stopped("kept");
    }
    // A tab that was left open deletes nothing.
    if (Date.now() - asked.at > DELETE_WITHIN_MS) {
      disarm();
      return stopped("tooOld");
    }
    // A pass on its way ends first.
    if (syncing) {
      await syncing;
    }
    const removed = await api.remove(asked.profileId);
    if (removed === "offline" || removed === "unavailable") {
      // It may be written all the same, so the next pass asks who the account is.
      cloud = undefined;
      unheard = true;
      return "unknown";
    }
    disarm();
    if (removed === "deleted") {
      device.save.clearDeleted(asked.profileId);
      signedOutHere();
      finished = asked;
      return "deleted";
    }
    if (removed === "tooOld") {
      unheard = false;
      return removed;
    }
    // No session, or another parent's: an earlier try or another phone may have deleted it.
    const gone = await askGone(asked.profileId);
    if (gone) {
      finished = asked;
      return "deleted";
    }
    if (gone === false) {
      unheard = false;
    }
    if (removed === "notYours") {
      // The card shows a parent that it was not asked about.
      await askAnew();
      return stopped("kept");
    }
    lost();
    if (gone === undefined) {
      unheard = true;
      return "unknown";
    }
    return "signedOut";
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

  const toGoogle = () => {
    if (!device.online()) {
      return false;
    }
    changes++;
    device.mark.set();
    device.leave();
    return true;
  };

  return {
    // For a screen, which follows it.
    view,
    question,
    sending,
    confirming,
    sync,
    // Asks the server only when there may be a session. A second call waits for the first.
    look,
    // False without internet, where leaving would end on the browser's own error page.
    signIn() {
      device.intent.remove();
      return toGoogle();
    },
    // "Lanjut" after what will be lost: to Google again, with the account to delete kept for the
    // way back. It says what to tell when there is no internet to leave by.
    signInToDelete() {
      if (device.online() && known?.show === "signedIn" && known.profileId) {
        device.intent.set(known.profileId);
      }
      return toGoogle() ? undefined : stopped<Trouble>("offline");
    },
    // Back from Google after "Lanjut": the last question, only for the same account. A card that
    // comes again, as after the phone was turned, asks this again.
    async toConfirm(asked: Intent, result: SignInResult): Promise<Back> {
      // An answer on its way decides first.
      if (answering) {
        await answering;
      }
      if (asked === finished) {
        return "done";
      }
      if (asked !== returned) {
        returned = asked;
        doomed = asked;
      }
      const seen = await look(result);
      // A tap on the last question meanwhile: its answer is the one that is told.
      if (answering) {
        await answering;
        return finished === asked ? "done" : undefined;
      }
      const trouble =
        seen.show === "offline" || seen.show === "unavailable" ? seen.show : undefined;
      // Answered, or the card closed: it says nothing more of the deletion.
      if (doomed !== asked) {
        return finished === asked ? "done" : trouble;
      }
      const mine = seen.show === "signedIn" && seen.profileId === asked.profileId;
      // Another account than the one asked about, as after another tab's sign-in, ends the question.
      if (sure && (mine || trouble)) {
        return "sure";
      }
      if (result === "ok" && mine && Date.now() - asked.at <= DELETE_WITHIN_MS) {
        setSure(true);
        return "sure";
      }
      disarm();
      const found = mine ? undefined : await deletedSince(asked);
      follow();
      if (found) {
        return found;
      }
      if (trouble) {
        return trouble === "offline" ? "keptOffline" : "keptStuck";
      }
      return result === "akun-lain" ? "keptOther" : "kept";
    },
    keep,
    deletedSince,
    // "Hapus akun" on the last question.
    deleteAccount: () => answer("delete", erase),
    // What stopped it, and then the parent stays signed in.
    signOut() {
      leaving ??= leave().finally(() => (leaving = undefined));
      return leaving;
    },
    // "Setuju".
    agree: () =>
      answer("agree", async () => {
        const { clears } = device.save.latest();
        const sent = await api.agree();
        if (sent.show === "agreed" && known?.show === "signedIn") {
          heard(sent.profile, clears);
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
