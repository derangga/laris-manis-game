// The consent text of docs/privacy-and-consent.md section 1, and the parent's answer to it. A part of
// the account card. A changed word needs a new CONSENT_VERSION.
import { createSignal, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import type { Sending } from "./account";

export function ConsentView(props: {
  // The card's title, which is the first line of the text.
  titleId: string;
  // The answer that is on its way. Box and buttons are off until it is in.
  sending: Sending | undefined;
  onAgree: () => void;
  onDecline: () => void;
  // "Hapus akun", for a parent who has a profile: deleting never needs agreeing first.
  onDelete?: (() => void) | undefined;
}) {
  const press = tapGuard();
  const [ticked, setTicked] = createSignal(false);
  // The end of the text was in view, by scrolling or because all of it fits.
  const [read, setRead] = createSignal(false);
  let text!: HTMLElement;

  const measure = () => {
    // No size yet while the card is not open. A scaled screen may stop a pixel short of the end.
    if (text.clientHeight > 0 && text.scrollTop + text.clientHeight >= text.scrollHeight - 2) {
      setRead(true);
    }
  };
  onSettled(() => {
    let frame = 0;
    // A frame later, or WebKit reports a ResizeObserver loop, as the box for the yes may then change.
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(text);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  // A button that goes off must not drop the focus out of the card.
  const give = (answer: () => void) =>
    press(() => {
      text.focus();
      answer();
    });

  // The two links go where the sentence has them.
  const [before, between, after] = m.consent_read({ terms: "|", privacy: "|" }).split("|");

  return (
    <div class="consent">
      <section
        class="consent-text"
        aria-labelledby={props.titleId}
        ref={(element) => {
          text = element;
          // A scroll area must take the focus, for the arrow keys. Set here, as the a11y lint rule
          // cannot know that this one scrolls.
          element.tabIndex = 0;
        }}
        onScroll={measure}
      >
        <p>{m.consent_intro()}</p>
        <h3>{m.consent_stored()}</h3>
        <ul>
          <li>{m.consent_stored_email()}</li>
          <li>{m.consent_stored_player()}</li>
          <li>{m.consent_stored_stars()}</li>
          <li>{m.consent_stored_time()}</li>
        </ul>
        <h3>{m.consent_not_stored()}</h3>
        <ul>
          <li>{m.consent_not_stored_child()}</li>
          <li>{m.consent_not_stored_answers()}</li>
        </ul>
        <p>{m.consent_delete()}</p>
        <p>{m.consent_decline()}</p>
        <p>
          {before}
          <a href="/ketentuan">
            <span>{m.title_terms()}</span>
          </a>
          {between}
          <a href="/privasi">
            <span>{m.settings_privacy()}</span>
          </a>
          {after}
        </p>
      </section>
      <fieldset class="consent-answer" disabled={props.sending !== undefined}>
        <label class="consent-agree">
          <input type="checkbox" onChange={(event) => setTicked(event.currentTarget.checked)} />
          <span>{m.consent_agree()}</span>
        </label>
        <div class="consent-buttons">
          <Show when={props.onDelete}>
            {(remove) => (
              <button
                type="button"
                class="account-link account-delete"
                onClick={press(() => remove()())}
              >
                {m.account_delete()}
              </button>
            )}
          </Show>
          <p class="consent-hint" aria-live="polite">
            <Show when={ticked() && !read()}>{m.consent_scroll()}</Show>
          </p>
          <QuietButton onClick={give(() => props.onDecline())}>
            {props.sending === "decline" ? m.account_checking() : m.consent_no()}
          </QuietButton>
          <Button disabled={!ticked() || !read()} onClick={give(() => props.onAgree())}>
            {props.sending === "agree" ? m.account_checking() : m.consent_yes()}
          </Button>
        </div>
      </fieldset>
    </div>
  );
}
