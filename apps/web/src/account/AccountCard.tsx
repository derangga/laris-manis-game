// "Untuk orang tua": sign-in, the terms and the privacy page, who is signed in, the consent text and
// whose stars these are.
import { iconBack, iconClose } from "@laris/art/screen-icons";
import type { SignInResult } from "@laris/protocol/api";
import {
  createEffect,
  createSignal,
  createUniqueId,
  For,
  Match,
  onCleanup,
  onSettled,
  Show,
  Switch,
} from "solid-js";
import { Art } from "../art/Art";
import { reloadIntoNewer } from "../message/MessageCard";
import { m } from "../paraglide/messages.js";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { createScreenScale } from "../ui/screen-scale";
import type { Answered } from "./account";
import { account } from "./app";
import { ConsentView } from "./ConsentView";
import { isInAppBrowser } from "./in-app";
import { tellAccount } from "./open";
import { WhoseView } from "./WhoseView";
import "../settings/settings.css";
import "./account.css";

export function AccountCard(props: {
  // The answer of Google's sign-in, right after it.
  result?: SignInResult | undefined;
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
  const leave = () => closeCard?.();
  let closed = false;
  onCleanup(() => {
    closed = true;
  });

  const look = async () => {
    const seen = await account.look(props.result);
    // A card that has closed did not ask for anything that it must say.
    if (!closed && (seen.show === "offline" || seen.show === "unavailable")) {
      tellAccount({ message: seen.show, retry: () => void look(), leave });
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
    } else if (stopped) {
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
  // Until the parent agrees to the text of today. After a sign-in as another parent was refused, the
  // card says that first, with "Keluar".
  const asking = () => signedIn()?.consentNeeded === true && props.result !== "akun-lain";
  // Whose stars these are, after the consent, and under the same rule.
  const whose = () =>
    signedIn()?.consentNeeded === false && props.result !== "akun-lain"
      ? account.question()
      : undefined;
  // The question can go without a tap, with the focus in it. The focus stays on the card.
  createEffect(
    () => whose() !== undefined,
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
      onClose={() => props.onClose()}
    >
      {(close) => {
        closeCard = close;
        return (
          <>
            <div class="settings-head">
              <h2 id={titleId} class="lm-dialog-title">
                {m.account_parents()}
              </h2>
              <button
                type="button"
                class="lm lm-quiet lm-quiet-icon settings-close"
                aria-label={m.close()}
                ref={(element) => (closeButton = element)}
                onClick={press(close)}
              >
                <Art drawings={[iconClose]} style={{ width: "24px", height: "24px" }} />
              </button>
            </div>
            <div class="account-body" aria-live="polite">
              <Switch fallback={<p>{m.account_checking()}</p>}>
                {/* The consent text is below, outside the part that is read out on each change. */}
                <Match when={asking()}>{null}</Match>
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
                <Show when={!whose()}>
                  <Links />
                </Show>
              }
            >
              <ConsentView
                titleId={titleId}
                sending={account.sending()}
                onAgree={() => void answer(account.agree)}
                onDecline={() => void answer(account.decline)}
              />
            </Show>
          </>
        );
      }}
    </Dialog>
  );
}

function Links() {
  return (
    <div class="settings-links">
      <For
        each={[
          ["/ketentuan", m.title_terms()],
          ["/privasi", m.settings_privacy()],
        ]}
      >
        {([href, name]) => (
          <a class="lm lm-quiet settings-link" href={href}>
            <span>{name}</span>
            <Art drawings={[iconBack]} style={{ width: "20px", height: "20px" }} />
          </a>
        )}
      </For>
    </div>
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
