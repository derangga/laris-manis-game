// Whose stars these are (system design, section 5): the stars on each side, the question, and once
// more before anything is removed. A part of the account card.
import { createSignal, createUniqueId, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import type { Question, Sending } from "./account";
import { Choice } from "./Choice";
import { sawQuestion } from "./open";

export function WhoseView(props: {
  question: Question;
  // The answer that is on its way. The buttons are off until it is in.
  sending: Sending | undefined;
  // A sign-out is on its way.
  leaving: boolean;
  onCombine: () => void;
  onAccount: () => void;
}) {
  // The question that "Pakai akun" was tapped on, so that new numbers start over.
  const [sure, setSure] = createSignal<Question>();
  const askId = createUniqueId();
  let view!: HTMLDivElement;
  const off = () => props.sending !== undefined || props.leaving;
  // It is on the screen, so no card comes by itself for it again.
  onSettled(sawQuestion);

  return (
    <div
      class="whose"
      role="group"
      aria-labelledby={askId}
      ref={(element) => {
        view = element;
        // Takes the focus to be read. Not in the order of Tab.
        element.tabIndex = -1;
      }}
    >
      <Show
        when={sure() === props.question}
        fallback={
          <>
            <Show when={props.question.from === "other"}>
              <p>{m.whose_other()}</p>
            </Show>
            <dl class="whose-sides">
              <div>
                <dt>{m.whose_here()}</dt>
                <dd>{m.card_stars({ count: props.question.here })}</dd>
              </div>
              <div>
                <dt>{m.whose_there()}</dt>
                <dd>{m.card_stars({ count: props.question.there })}</dd>
              </div>
            </dl>
            <h3 id={askId}>{m.whose_same()}</h3>
            <div class="whose-foot">
              {/* What each button does, a line each. */}
              <p>
                <span>{m.whose_choices_combine()}</span> <span>{m.whose_choices_account()}</span>
              </p>
              <Choice
                first={props.sending === "combine" ? m.account_checking() : m.whose_combine()}
                onFirst={() => props.onCombine()}
                second={m.whose_account()}
                onSecond={() => setSure(props.question)}
                off={off()}
                focus={() => view.focus()}
              />
            </div>
          </>
        }
      >
        <h3 id={askId}>{m.whose_sure()}</h3>
        <p>{m.whose_removed({ count: props.question.here })}</p>
        <p>{m.whose_taken({ count: props.question.there })}</p>
        <p>{m.whose_kept()}</p>
        <Choice
          first={m.whose_keep()}
          onFirst={() => setSure(undefined)}
          second={props.sending === "account" ? m.account_checking() : m.whose_remove()}
          onSecond={() => props.onAccount()}
          off={off()}
          focus={() => view.focus()}
        />
      </Show>
    </div>
  );
}
