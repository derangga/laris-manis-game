// Nenek's card for the account. A chunk of its own, which must be in when the card's own does not
// download.
import { createUniqueId, Show } from "solid-js";
import { reloadIntoNewer } from "../message/MessageCard";
import type { Reload } from "../message/MessageCard";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { Nenek } from "../ui/Nenek";
import { QuietButton } from "../ui/QuietButton";
import { createScreenScale } from "../ui/screen-scale";
import "../message/message.css";
import "./account.css";

const TEXT = {
  offline: m.account_offline,
  unavailable: m.account_unavailable,
  notSignedIn: m.account_not_signed_in,
  notSignedOut: m.account_not_signed_out,
  deleted: m.account_deleted,
  // Nothing was deleted, and why.
  kept: m.account_kept,
  keptOther: m.account_kept_other,
  keptOffline: m.account_kept_offline,
  keptStuck: m.account_kept_stuck,
  keptSignedOut: m.account_kept_signed_out,
  keptOld: m.account_kept_old,
  unknown: m.account_delete_unknown,
};

export type Notice = keyof typeof TEXT;

export function NoticeCard(props: {
  message: Notice;
  // With what to try again, after "Coba lagi".
  onClose: (again: (() => void) | undefined) => void;
  // "Coba lagi" and "Main sendiri", in place of "Oke".
  onRetry?: ((reload: Reload) => void) | undefined;
}) {
  const press = tapGuard();
  const textId = createUniqueId();
  const scale = createScreenScale();
  let retry: (() => void) | undefined;

  return (
    <Dialog
      class="message notice"
      labelledBy={textId}
      scale={scale()}
      // "Coba lagi" closes the card first, so that the next card can take the focus.
      onClose={() => props.onClose(retry)}
    >
      {(close) => (
        <>
          <Nenek class="message-nenek" />
          <div class="message-body">
            <p id={textId}>{TEXT[props.message]()}</p>
            <Show
              when={props.onRetry}
              fallback={<Button onClick={press(close)}>{m.key_ok()}</Button>}
            >
              <div class="message-buttons">
                <Button
                  onClick={press(() => {
                    const again = props.onRetry;
                    retry = () => again?.(reloadIntoNewer);
                    close();
                  })}
                >
                  {m.try_again()}
                </Button>
                <QuietButton onClick={press(close)}>{m.account_play()}</QuietButton>
              </div>
            </Show>
          </div>
        </>
      )}
    </Dialog>
  );
}
