// "Hapus akun" (system design, section 5): what will be lost, and after Google the last question.
// A part of the account card.
import { createUniqueId, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import type { Sending } from "./account";
import { Choice } from "./Choice";

export function DeleteView(props: {
  // The last question, after the new sign-in.
  sure: boolean;
  email: string;
  sending: Sending | undefined;
  onKeep: () => void;
  // "Lanjut" to Google, and on the last question "Hapus akun".
  onGoOn: () => void;
}) {
  const titleId = createUniqueId();
  let view!: HTMLDivElement;
  // It takes the focus to be read, and no button does.
  onSettled(() => view.focus());
  const goOn = () => {
    if (!props.sure) {
      return m.delete_next();
    }
    return props.sending === "delete" ? m.account_checking() : m.account_delete();
  };

  return (
    <div
      class="whose"
      role="group"
      aria-labelledby={titleId}
      ref={(element) => {
        view = element;
        element.tabIndex = -1;
      }}
    >
      <h3 id={titleId}>{props.sure ? m.delete_sure() : m.delete_title()}</h3>
      <Show when={props.sure}>
        <p class="account-email">{props.email}</p>
      </Show>
      <p>{m.delete_lost()}</p>
      <Show when={!props.sure}>
        <p>{m.delete_google()}</p>
      </Show>
      <Choice
        first={m.whose_keep()}
        onFirst={() => props.onKeep()}
        second={goOn()}
        onSecond={() => props.onGoOn()}
        off={props.sending !== undefined}
        focus={() => view.focus()}
      />
    </div>
  );
}
