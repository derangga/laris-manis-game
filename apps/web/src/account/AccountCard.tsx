// "Untuk orang tua": sign-in, the terms and the privacy page, who is signed in, the consent text,
// whose stars these are, and "Hapus akun".
import { iconBack, iconClose } from "@laris/art/screen-icons";
import type { SignInResult } from "@laris/protocol/api";
import {
  createEffect,
  createSignal,
  createUniqueId,
  Match,
  onCleanup,
  onSettled,
  Show,
  Switch,
} from "solid-js";
import { Art } from "../art/Art";
import { reloadIntoNewer } from "../message/MessageCard";
import { m } from "../paraglide/messages.js";
import { settingsShown, showSettings } from "../settings/open";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { createScreenScale } from "../ui/screen-scale";
import type { Answered, Deletion } from "./account";
import { account } from "./app";
import { ConsentView } from "./ConsentView";
import { DeleteView } from "./DeleteView";
import { isInAppBrowser } from "./in-app";
import type { Intent } from "./intent";
import type { Notice } from "./NoticeCard";
import { tellAccount } from "./open";
import { WhoseView } from "./WhoseView";
import "../settings/settings.css";
import "./account.css";

// What the parent hears of a deletion that was asked for.
const NOTICES: Record<Deletion, Notice> = {
  deleted: "deleted",
  kept: "kept",
  signedOut: "keptSignedOut",
  tooOld: "keptOld",
  offline: "keptOffline",
  unavailable: "keptStuck",
  unknown: "unknown",
};

// "Lanjut": to Google again.
const toGoogle = () => {
  const stopped = account.signInToDelete();
  if (stopped) {
    tellAccount({ message: NOTICES[stopped] });
  }
};

export function AccountCard(props: {
  // The answer of Google's sign-in, right after it.
  result?: SignInResult | undefined;
  // The account that the parent came back from Google to delete.
  asked?: Intent | undefined;
  onClose: () => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();
  const scale = createScreenScale();
  const inApp = isInAppBrowser(navigator.userAgent);
  const view = account.view;
  const [leaving, setLeaving] = createSignal(false);
  let closeButton!: HTMLButtonElement;
  let closeCard: (() => void) | undefined;

  // "Main sendiri" on Nenek's card closes this one too.
  const leave = () => {
    if (!closed) {
      closeCard?.();
    }
  };
  let closed = false;
  onCleanup(() => {
    closed = true;
  });

  const again = () => void look();
  const look = async () => {
    const { asked, result } = props;
    if (asked && result) {
      const back = await account.toConfirm(asked, result);
      if (back === "deleted" || back === "done") {
        if (back === "deleted") {
          tellAccount({ message: back });
        }
        // A card that has gone has no dialog to close.
        if (!closed) {
          closeCard?.();
        }
        return;
      }
      const trouble = back === "offline" || back === "unavailable";
      // What came of the deletion is said also by a card that the phone's turn has taken away, and
      // the next card is then quiet.
      if (back && back !== "sure" && !(closed && trouble)) {
        const retry = !closed && (trouble || back === "keptOffline" || back === "keptStuck");
        // Nenek's card runs "leave" on "Oke" too, so it goes only with "Main sendiri".
        tellAccount({
          message: back,
          retry: retry ? again : undefined,
          leave: retry ? leave : undefined,
        });
      }
      return;
    }
    const seen = await account.look(result);
    // A card that has closed did not ask for anything that it must say.
    if (!closed && (seen.show === "offline" || seen.show === "unavailable")) {
      tellAccount({ message: seen.show, retry: again, leave });
    }
  };
  // "Hapus akun" was tapped, and what will be lost is on the card.
  const [warned, setWarned] = createSignal(false);
  // The last question. What came of it is said even if the card has closed since.
  const erase = async () => {
    const came = await account.deleteAccount();
    if (!came || came === "newer") {
      return;
    }
    // Back to the first step.
    if (came === "tooOld") {
      setWarned(true);
    }
    tellAccount({ message: NOTICES[came] });
    if (came === "deleted" && !closed) {
      closeCard?.();
    }
  };
  const signIn = () => {
    if (!account.signIn()) {
      tellAccount({ message: "offline", retry: signIn, leave });
    }
  };
  // What stopped it is said even if the card has closed since: the parent is still signed in.
  const signOut = async () => {
    setLeaving(true);
    const trouble = await account.signOut();
    setLeaving(false);
    if (trouble === "offline") {
      tellAccount({ message: "notSignedOut" });
    } else if (trouble) {
      tellAccount({ message: trouble, retry: () => void signOut(), leave });
    } else {
      // "Keluar" is gone, and the focus stays on the card.
      closeButton.focus();
    }
  };
  // As signOut: what stopped it is said even if the card has closed since. The card stays as it was.
  const answer = async (send: () => Promise<Answered>) => {
    const stopped = await send();
    if (stopped === "newer") {
      // The page is older than the text that is asked for now. Never under a child who plays.
      if (!(await reloadIntoNewer(() => !closed)) && !closed) {
        tellAccount({ message: "unavailable" });
      }
    } else if (stopped === "offline" || stopped === "unavailable") {
      tellAccount({ message: stopped });
    } else if (!document.activeElement?.closest(".whose")) {
      // The buttons are gone, and the focus stays on the card. On a question that is still there, it
      // is where it should be.
      closeButton.focus();
    }
  };
  onSettled(() => void look());

  const signedIn = () => {
    const seen = view();
    return seen?.show === "signedIn" ? seen : undefined;
  };
  // A parent without a profile never agreed, and "Tidak setuju" deletes them.
  const deletable = () => signedIn()?.profileId !== undefined;
  // The two steps of "Hapus akun" on the card: what will be lost, and the last question.
  const sure = () => signedIn() !== undefined && account.confirming();
  const lost = () => !account.confirming() && warned() && deletable();
  const removing = () => sure() || lost();
  // Until the parent agrees to the text of today. After a sign-in as another parent was refused, the
  // card says that first, with "Keluar".
  const asking = () =>
    signedIn()?.consentNeeded === true && props.result !== "akun-lain" && !removing();
  // Whose stars these are, after the consent, and under the same rule.
  const whose = () =>
    signedIn()?.consentNeeded === false && props.result !== "akun-lain" && !removing()
      ? account.question()
      : undefined;
  // A question can go without a tap on its last button, with the focus in it. The focus stays on the
  // card.
  createEffect(
    () => whose() !== undefined || removing(),
    (asks, asked) => {
      if (asked && !asks && document.activeElement === document.body) {
        closeButton.focus();
      }
    },
  );
  const cardClass = () => {
    if (asking()) {
      return "settings account account-consent";
    }
    return whose() ? "settings account account-whose" : "settings account";
  };

  return (
    <Dialog
      class={cardClass()}
      labelledBy={titleId}
      scale={scale()}
      onClose={() => {
        account.keep();
        props.onClose();
      }}
    >
      {(close) => {
        // The settings wait behind this card. Only the arrow and Escape go back to them.
        const closeAll = () => {
          showSettings(false);
          close();
        };
        closeCard = closeAll;
        return (
          <>
            <div class="settings-head">
              <Show when={settingsShown()}>
                <button
                  type="button"
                  class="lm lm-quiet lm-quiet-icon settings-back"
                  aria-label={m.back_to_settings()}
                  onClick={press(close)}
                >
                  <Art drawings={[iconBack]} style={{ width: "24px", height: "24px" }} />
                </button>
              </Show>
              <h2 id={titleId} class="lm-dialog-title">
                {m.account_parents()}
              </h2>
              {/* The card of the question about the stars has no room below. */}
              <Show when={whose()}>
                <DeleteLink onClick={press(() => setWarned(true))} />
              </Show>
              <button
                type="button"
                class="lm lm-quiet lm-quiet-icon settings-close"
                aria-label={m.close()}
                ref={(element) => (closeButton = element)}
                onClick={press(closeAll)}
              >
                <Art drawings={[iconClose]} style={{ width: "24px", height: "24px" }} />
              </button>
            </div>
            <div class="account-body" aria-live="polite">
              <Switch fallback={<p>{m.account_checking()}</p>}>
                {/* The consent text is below, outside the part that is read out on each change. */}
                <Match when={asking()}>{null}</Match>
                {/* One part for each step, so that the focus and the tap guard start anew. */}
                <Match when={lost()}>
                  <DeleteView
                    sure={false}
                    email=""
                    sending={account.sending()}
                    onKeep={() => setWarned(false)}
                    onGoOn={toGoogle}
                  />
                </Match>
                <Match when={sure()}>
                  <DeleteView
                    sure={true}
                    email={signedIn()?.email ?? ""}
                    sending={account.sending()}
                    onKeep={account.keep}
                    onGoOn={() => void erase()}
                  />
                </Match>
                <Match when={signedIn()}>
                  {(seen) => (
                    <>
                      <Show when={props.result === "akun-lain"}>
                        <p>{m.account_other()}</p>
                      </Show>
                      <div class="account-who">
                        <p>
                          {m.account_signed_in()}
                          <span class="account-email">{seen().email}</span>
                        </p>
                        <button
                          type="button"
                          class="lm lm-quiet account-out"
                          onClick={press(() => void signOut())}
                        >
                          <span>{leaving() ? m.account_checking() : m.account_sign_out()}</span>
                        </button>
                      </div>
                      <Show when={whose()}>
                        {(question) => (
                          <WhoseView
                            question={question()}
                            sending={account.sending()}
                            leaving={leaving()}
                            onCombine={() => void answer(account.combine)}
                            onAccount={() => void answer(account.useAccount)}
                          />
                        )}
                      </Show>
                    </>
                  )}
                </Match>
                <Match when={view()}>
                  {(seen) => (
                    <>
                      <p>{seen().show === "ended" ? m.account_ended() : m.account_about()}</p>
                      <Show when={inApp}>
                        <p class="account-note">{m.account_in_app()}</p>
                      </Show>
                      <button type="button" class="account-google" onClick={press(signIn)}>
                        <GoogleLogo />
                        {m.account_google()}
                      </button>
                    </>
                  )}
                </Match>
              </Switch>
            </div>
            <Show
              when={asking()}
              fallback={
                <Show when={!whose() && !removing()}>
                  <div class="account-foot">
                    <a class="lm account-link" href="/ketentuan">
                      {m.title_terms()}
                    </a>
                    <a class="lm account-link" href="/privasi">
                      {m.settings_privacy()}
                    </a>
                    <Show when={deletable()}>
                      <DeleteLink onClick={press(() => setWarned(true))} />
                    </Show>
                  </div>
                </Show>
              }
            >
              <ConsentView
                titleId={titleId}
                sending={account.sending()}
                onAgree={() => void answer(account.agree)}
                onDecline={() => void answer(account.decline)}
                onDelete={deletable() ? () => setWarned(true) : undefined}
              />
            </Show>
          </>
        );
      }}
    </Dialog>
  );
}

// Words as quiet as the page links, at the other end of their row, and away from "Keluar".
function DeleteLink(props: { onClick: () => void }) {
  return (
    <button type="button" class="account-link account-delete" onClick={() => props.onClick()}>
      {m.account_delete()}
    </button>
  );
}

// Google's "G", as its branding rules give it. Its colours and shape stay as they are.
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
