// Nenek's card, as MessageCard of the mockup.
import { iconMap } from "@laris/art/screen-icons";
import type { StageId } from "@laris/game/stages";
import { createUniqueId, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { Nenek } from "../ui/Nenek";
import { QuietButton } from "../ui/QuietButton";
import { createScreenScale } from "../ui/screen-scale";
import type { Message } from "./due";
import "./message.css";

// How long a waiting version may take to take over.
const TAKE_OVER_MS = 4000;

const TEXT = {
  damaged: m.message_damaged,
  cannotSave: m.message_cannot_save,
  rest: m.message_rest,
  offline: m.message_no_internet_world,
  cannotDraw: m.message_hypermarket_cannot,
  cannotDrawBranch: m.message_branch_cannot,
  offlineBranch: m.message_branch_offline,
};

// The note while the hypermarket or a branch is on its way, under the stage card or else at the foot of the map.
// Returns how to take it away. It is not a card, so that any tap still reaches what is under it.
export function waitNote(stage: StageId) {
  const note = document.createElement("p");
  note.className = "lm wait-note";
  note.setAttribute("role", "status");
  (document.querySelector("dialog[open]:not(.turn)") ?? document.querySelector(".map"))?.append(
    note,
  );
  // Written after it is in the page, so that a screen reader hears it.
  const wait = stage.startsWith("6-") ? m.message_branch_wait : m.message_hypermarket_wait;
  setTimeout(() => (note.textContent = wait()), 50);
  return () => note.remove();
}

// A page older than the last deploy cannot download a world, so a waiting version takes over and the
// page reloads. False when there is none, or it does not take over.
async function reloadIntoNewer() {
  const worker = navigator.serviceWorker;
  const waiting = (await worker?.getRegistration())?.waiting;
  if (!worker || !waiting) {
    return false;
  }
  const changed = new Promise<boolean>((resolve) => {
    worker.addEventListener("controllerchange", () => resolve(true), { once: true });
    setTimeout(resolve, TAKE_OVER_MS, false);
  });
  waiting.postMessage("take over");
  if (!(await changed)) {
    return false;
  }
  location.reload();
  return true;
}

export function MessageCard(props: {
  message: Message | keyof typeof TEXT;
  onClose: () => void;
  // For a download that failed: "Coba lagi" and the way back to the map, in place of "Oke".
  onRetry?: (() => void) | undefined;
}) {
  const press = tapGuard();
  const textId = createUniqueId();
  const scale = createScreenScale();
  let retry: (() => void) | undefined;

  return (
    <Dialog
      class="message"
      labelledBy={textId}
      scale={scale()}
      // Tried again only once the card is closed, so that its closing does not call the try off.
      onClose={() => {
        const again = retry;
        props.onClose();
        again?.();
      }}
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
                    retry = () =>
                      void reloadIntoNewer().then((reloading) => {
                        if (!reloading) {
                          again?.();
                        }
                      });
                    close();
                  })}
                >
                  {m.try_again()}
                </Button>
                <QuietButton icon={iconMap} onClick={press(close)}>
                  {m.map()}
                </QuietButton>
              </div>
            </Show>
          </div>
        </>
      )}
    </Dialog>
  );
}
