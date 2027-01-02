import { iconSettings } from "@laris/art/screen-icons";
import { Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { settingsShown, showSettings } from "./open";
import { SettingsDialog } from "./SettingsDialog";

// The settings, in the screen's upper right corner.
export function SettingsButton(props: { scale: number }) {
  const press = tapGuard();

  return (
    <>
      <button
        type="button"
        class="lm lm-quiet lm-quiet-icon lm-settings"
        aria-label={m.settings_title()}
        aria-haspopup="dialog"
        onClick={press(() => showSettings(true))}
      >
        <Art drawings={[iconSettings]} style={{ width: "26px", height: "26px" }} />
      </button>
      <Show when={settingsShown()}>
        <SettingsDialog scale={props.scale} onClose={() => showSettings(false)} />
      </Show>
    </>
  );
}
