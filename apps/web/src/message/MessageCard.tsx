// Nenek's card, as MessageCard of the mockup.
import { iconMap } from "@laris/art/screen-icons";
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

const TEXT = {
  damaged: m.message_damaged,
  cannotSave: m.message_cannot_save,
  rest: m.message_rest,
  offline: m.message_no_internet_world,
  cannotDraw: m.message_hypermarket_cannot,
  cannotDrawBranch: m.message_branch_cannot,
  offlineBranch: m.message_branch_offline,
  offlineWarung: m.message_warung_offline,
};

// How long it may take to learn whether there is a new version, without or with bad internet.
const LOOK_MS = 4000;
// How long a new version may take to install. A longer one is waited for again at the next try.
const INSTALL_MS = 30_000;
// How long a waiting version may take to take over.
const TAKE_OVER_MS = 4000;

const within = (ms: number, done: Promise<unknown>) =>
  Promise.race([
    done,
    new Promise((resolve) => {
      setTimeout(resolve, ms);
    }),
  ]);

// The newer version that is ready to take over, if there is one.
async function newer(registration: ServiceWorkerRegistration) {
  // An open page has not looked by itself. update() would wait behind an install that has begun.
  if (!registration.installing) {
    await within(
      LOOK_MS,
      registration.update().catch(() => {}),
    );
  }
  const { installing } = registration;
  if (installing?.state === "installing") {
    // Until "installed", or "redundant" if it failed.
    await within(
      INSTALL_MS,
      new Promise((resolve) => {
        installing.addEventListener("statechange", resolve, { once: true });
      }),
    );
  }
  return registration.waiting;
}

// A newer version took over this page, and the reload did not happen.
let replaced = false;

// A page older than the last deploy cannot download a world, so the newer version takes over and the
// page reloads. False when there is none, it does not take over, or the child asked for something else.
async function reloadIntoNewer(stillWanted: () => boolean) {
  const worker = navigator.serviceWorker;
  // Rejects when storage is blocked. The download is then tried again as it is.
  const registration = await worker?.getRegistration().catch(() => null);
  // On a first visit nothing is active yet, and the worker that installs is this version's own.
  if (!worker || !registration?.active) {
    return false;
  }
  if (!replaced) {
    const waiting = await newer(registration);
    if (!waiting || !stillWanted()) {
      return false;
    }
    const changed = new Promise((resolve) => {
      const took = () => {
        replaced = true;
        resolve(true);
      };
      worker.addEventListener("controllerchange", took, { once: true });
      setTimeout(resolve, TAKE_OVER_MS);
    });
    waiting.postMessage("take over");
    await changed;
  }
  if (!replaced || !stillWanted()) {
    return false;
  }
  location.reload();
  return true;
}

export type Reload = typeof reloadIntoNewer;

export function MessageCard(props: {
  message: Message | keyof typeof TEXT;
  onClose: () => void;
  // For a download that failed: "Coba lagi" and the way back to the map, in place of "Oke".
  onRetry?: ((reload: Reload) => void) | undefined;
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
                    retry = () => again?.(reloadIntoNewer);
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
