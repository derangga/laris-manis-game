// Nenek's messages: when each one is due, and the one card that is up.
import { createEffect, createSignal, onSettled, Show, untrack } from "solid-js";
import { present } from "../present";
import { save } from "../save/app";
import { nextMessage } from "./due";
import type { Message } from "./due";
import type * as Card from "./MessageCard";
import { createRestTimer } from "./rest-timer";

export function Messages(props: {
  screen: string;
  // The turn-phone screen covers the game.
  upright: boolean;
  // Another screen is on its way, and a card must not be up when it comes.
  loading: boolean;
}) {
  const [hidden, setHidden] = createSignal(document.hidden);
  const [restDue, setRestDue] = createSignal(false);
  const [told, setTold] = createSignal<ReadonlySet<Message>>(new Set<Message>());
  const [closes, setCloses] = createSignal(0);
  // The card is downloaded on its own, as it is rare.
  const [card, setCard] = createSignal<typeof Card>();
  const [shown, setShown] = createSignal<Message>();
  const rest = createRestTimer(() => setRestDue(true));

  createEffect(
    () => !hidden() && !props.upright,
    (running) => rest.run(running),
  );

  createEffect(
    () => ({
      message: nextMessage({
        screen: props.screen,
        damaged: save.state().damaged,
        cannotSave: save.state().cannotSave,
        restDue: restDue(),
        told: told(),
      }),
      free: !props.upright && !props.loading,
      loaded: card(),
      // Read so that this runs again when another card closes.
      closes: closes(),
    }),
    ({ message, free, loaded }) => {
      if (!message || !free) {
        return;
      }
      // After a failed download the message stays due, and the next change tries again.
      if (!loaded) {
        return void import("./MessageCard").then(setCard, () => {});
      }
      // Never over another card: the stage card, the settings, or a message that is up.
      if (!document.querySelector("dialog[open]:not(.turn)")) {
        setShown(message);
      }
    },
  );

  const seen = () => setHidden(document.hidden);
  const closed = () => setCloses((count) => count + 1);
  onSettled(() => {
    document.addEventListener("visibilitychange", seen);
    // `close` does not bubble.
    addEventListener("close", closed, true);
    return () => {
      rest.run(false);
      document.removeEventListener("visibilitychange", seen);
      removeEventListener("close", closed, true);
    };
  });

  const close = (message: Message) => {
    if (message === "rest") {
      setRestDue(false);
      rest.restart();
    } else {
      setTold((before) => new Set(before).add(message));
    }
    setShown(undefined);
  };

  return (
    <Show when={shown()} keyed>
      {(message: Message) => {
        const { MessageCard } = present(untrack(card), "message card");
        return <MessageCard message={message} onClose={() => close(message)} />;
      }}
    </Show>
  );
}
