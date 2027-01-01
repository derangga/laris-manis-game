// Whose stars these are (system design, section 5): the stars on each side, the question, and once
// more before anything is removed. A part of the account card.
import { createSignal, createUniqueId, onCleanup, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import type { Question, Sending } from "./account";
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

  // Each step is a part of its own, so that a second tap on the spot of "Pakai akun" meets a new
  // guard. A button that goes away or off must not drop the focus out of the card.
  function Buttons(step: {
    first: string;
    onFirst: () => void;
    second: string;
    onSecond: () => void;
  }) {
    const press = tapGuard();
    let row!: HTMLFieldSetElement;
    // New numbers take the second step away without a tap.
    onCleanup(() => {
      if (row.contains(document.activeElement)) {
        view.focus();
      }
    });
    const give = (action: () => void) =>
      press(() => {
        view.focus();
        action();
      });
    // The one that removes nothing comes first, and is the big one.
    return (
      <fieldset class="whose-buttons" ref={(element) => (row = element)} disabled={off()}>
        <Button onClick={give(() => step.onFirst())}>{step.first}</Button>
        <QuietButton onClick={give(() => step.onSecond())}>{step.second}</QuietButton>
      </fieldset>
    );
  }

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
              <Buttons
                first={props.sending === "combine" ? m.account_checking() : m.whose_combine()}
                onFirst={() => props.onCombine()}
                second={m.whose_account()}
                onSecond={() => setSure(props.question)}
              />
            </div>
          </>
        }
      >
        <h3 id={askId}>{m.whose_sure()}</h3>
        <p>{m.whose_removed({ count: props.question.here })}</p>
        <p>{m.whose_taken({ count: props.question.there })}</p>
        <p>{m.whose_kept()}</p>
        <Buttons
          first={m.whose_keep()}
          onFirst={() => setSure(undefined)}
          second={props.sending === "account" ? m.account_checking() : m.whose_remove()}
          onSecond={() => props.onAccount()}
        />
      </Show>
    </div>
  );
}
