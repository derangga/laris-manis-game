// The two buttons of a step that removes something: a part of the account card.
import { onCleanup } from "solid-js";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";

// Each step has its own, so that a second tap on the same spot meets a new guard.
export function Choice(props: {
  // The one that removes nothing comes first, and is the big one.
  first: string;
  onFirst: () => void;
  second: string;
  onSecond: () => void;
  // While an answer is on its way.
  off: boolean;
  // A button that goes away or off must not drop the focus out of the card.
  focus: () => void;
}) {
  const press = tapGuard();
  let row!: HTMLFieldSetElement;
  // A step that goes without a tap.
  onCleanup(() => {
    if (row.contains(document.activeElement)) {
      props.focus();
    }
  });
  const give = (action: () => void) =>
    press(() => {
      props.focus();
      action();
    });
  return (
    <fieldset class="whose-buttons" ref={(element) => (row = element)} disabled={props.off}>
      <Button onClick={give(() => props.onFirst())}>{props.first}</Button>
      <QuietButton onClick={give(() => props.onSecond())}>{props.second}</QuietButton>
    </fieldset>
  );
}
