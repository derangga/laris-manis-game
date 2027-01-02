import { iconSettings } from "@laris/art/screen-icons";
import { createEffect, Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { settingsAside, settingsShown, showSettings } from "./open";
import { SettingsDialog } from "./SettingsDialog";

// The settings, in the screen's upper right corner.
export function SettingsButton(props: { scale: number }) {
  const press = tapGuard();
  let button!: HTMLButtonElement;
  // The card that took their place closed both, and the browser then finds no way back for the focus.
  createEffect(settingsShown, (shown, before) => {
    if (before && !shown && settingsAside()) {
      button.focus();
    }
  });

  return (
    <>
      <button
        type="button"
        ref={(element) => (button = element)}
        class="lm lm-quiet lm-quiet-icon lm-settings"
        aria-label={m.settings_title()}
        aria-haspopup="dialog"
        onClick={press(() => showSettings(true))}
      >
        <Art drawings={[iconSettings]} style={{ width: "26px", height: "26px" }} />
      </button>
      <Show when={settingsShown() && !settingsAside()}>
        <SettingsDialog scale={props.scale} onClose={() => showSettings(false)} />
      </Show>
    </>
  );
}
