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

type Device = {
  readonly mark: Mark;
  readonly profileId: () => string | null;
  readonly online: () => boolean;
  // To Google, as a whole page.
  readonly leave: () => void;
};

// Runs after every successful /api/me. The consent screen (#170) starts from here.
const signedIn = ({ email, consentNeeded }: Account): Known => ({
  show: "signedIn",
  email,
  consentNeeded,
});

export function createAccount(api: AccountApi, device: Device) {
  // A sign-in tap or a sign-out makes an answer that was asked for before it out of date.
  let changes = 0;
  let looking: Promise<View> | undefined;
  let leaving: Promise<Trouble | undefined> | undefined;
  const [view, setView] = createSignal<Known>();

  const signedOut = (): Known => ({ show: device.profileId() === null ? "signedOut" : "ended" });
  // A trouble is not kept: it says nothing about who is signed in.
  const know = (known: Known) => {
    setView(known);
    return known;
  };

  const ask = async (): Promise<View> => {
    const before = changes;
    const answer = await api.me();
    if (before !== changes) {
      return signedOut();
    }
    if (answer.show === "signedIn") {
      // Again, for a browser that lost the mark or cannot store it.
      device.mark.set();
      return know(signedIn(answer.account));
    }
    if (answer.show !== "signedOut") {
      return answer;
    }
    // With a profile the mark stays, so that the game asks again (database design).
    if (device.profileId() === null) {
      device.mark.remove();
    }
    return know(signedOut());
  };

  return {
    // For a screen, which follows it.
    view,
    // Asks the server only when there may be a session. A second call waits for the first.
    async look(returned?: SignInResult): Promise<View> {
      // Who is signed in is only known once a sign-out on its way is done.
      if (leaving) {
        await leaving;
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
            changes++;
            device.mark.remove();
            setView({ show: "signedOut" });
          }
          return trouble;
        })
        .finally(() => (leaving = undefined));
      return leaving;
    },
  };
}

export type AccountStore = ReturnType<typeof createAccount>;
