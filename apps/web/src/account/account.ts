// What this device knows of the parent's account, and what the answers of the API change in it. The
// save is only read: nothing here changes or clears it.
import type { SignInResult } from "@laris/protocol/api";
import { createSignal } from "solid-js";
import type { Account, AccountApi, Trouble } from "./client";
import type { Mark } from "./mark";

// Who is signed in, which the card shows.
export type Known =
  | { readonly show: "signedOut" }
  // The parent of a joined save has to sign in again.
  | { readonly show: "ended" }
  | { readonly show: "signedIn"; readonly email: string; readonly consentNeeded: boolean };

export type View = Known | { readonly show: Trouble };

// What came of an answer to the consent text, if the parent has to hear of it. "newer": the text of
// this build is out of date.
export type Answered = Trouble | "newer" | undefined;

type Device = {
  readonly mark: Mark;
  readonly profileId: () => string | null;
  readonly online: () => boolean;
  // To Google, as a whole page.
  readonly leave: () => void;
};

// Runs after every successful /api/me, and after "Setuju". The join (#171) starts from here.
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
  const [view, setView] = createSignal<Known>();
  // Memory too: a signal read is stale until Solid flushes.
  let known: Known | undefined;
  // The parent's answer on its way, which a card that is opened again shows too.
  const [sending, setSending] = createSignal<"agree" | "decline">();

  const signedOut = (): Known => ({ show: device.profileId() === null ? "signedOut" : "ended" });
  // A trouble is not kept: it says nothing about who is signed in.
  const know = (next: Known) => {
    known = next;
    setView(next);
    return next;
  };
  // The server says that there is no session.
  const lost = () => {
    // With a profile the mark stays, so that the game asks again (database design).
    if (device.profileId() === null) {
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
    const found = await api.me();
    if (before !== changes) {
      return known ?? signedOut();
    }
    if (found.show === "signedIn") {
      // Again, for a browser that lost the mark or cannot store it.
      device.mark.set();
      return know(signedIn(found.account));
    }
    return found.show === "signedOut" ? lost() : found;
  };

  // What the server has now. An earlier question on its way will say what is out of date.
  const askAnew = () => {
    changes++;
    return ask();
  };

  // One answer to the consent text at a time. The buttons are off meanwhile.
  const answer = (which: "agree" | "decline", send: () => Promise<Answered>) => {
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

  return {
    // For a screen, which follows it.
    view,
    sending,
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
      if (!justSignedIn && !device.mark.has() && device.profileId() === null) {
        return know(signedOut());
      }
      looking ??= ask().finally(() => (looking = undefined));
      return looking;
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
      leaving ??= api
        .signOut()
        .then((trouble) => {
          if (!trouble) {
            signedOutHere();
          }
          return trouble;
        })
        .finally(() => (leaving = undefined));
      return leaving;
    },
    // "Setuju".
    agree: () =>
      answer("agree", async () => {
        const sent = await api.agree();
        if (sent.show === "agreed" && known?.show === "signedIn") {
          know(signedIn({ email: known.email, consentNeeded: false, profile: sent.profile }));
        } else if (sent.show === "signedOut") {
          lost();
        }
        // Also after trouble: a yes that seemed to fail may be written. And another tab may have
        // signed in as another parent.
        const now = await askAnew();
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
  };
}

export type AccountStore = ReturnType<typeof createAccount>;
