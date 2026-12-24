// The three switches, the same in the settings and in the pause. A change is saved at once.
import type { Drawing } from "@laris/art/format";
import { iconCheck, iconMusic, iconNoTimer, iconSound } from "@laris/art/screen-icons";
import { Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { save } from "../save/app";
import type { Settings } from "../save/save";
import { tapGuard } from "../ui/guard";
import "./settings.css";

function SettingRow(props: {
  icon: Drawing;
  label: string;
  note?: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      class="lm lm-row"
      role="switch"
      aria-checked={props.on ? "true" : "false"}
      onClick={() => props.onToggle()}
    >
      <Art drawings={[props.icon]} style={{ width: "28px", height: "28px" }} />
      <span class="lm-row-label">
        {props.label}
        <Show when={props.note}>
          <span class="lm-row-note">{props.note}</span>
        </Show>
      </span>
      <span class={["lm-switch", { "lm-switch-on": props.on }]} aria-hidden="true">
        <Art drawings={[iconCheck]} class="lm-switch-check" />
        <span class="lm-switch-knob lm-knob" />
      </span>
    </button>
  );
}

export function SettingsSwitches() {
  const press = tapGuard();
  const settings = () => save.state().data.settings;
  const change = (part: Partial<Settings>) => save.setSettings({ ...settings(), ...part });

  return (
    <>
      <SettingRow
        icon={iconSound}
        label={m.settings_sound()}
        on={settings().sound}
        onToggle={press(() => change({ sound: !settings().sound }))}
      />
      <SettingRow
        icon={iconMusic}
        label={m.settings_music()}
        on={settings().music}
        onToggle={press(() => change({ music: !settings().music }))}
      />
      {/* The switch is about having no timer, so it is on when the timer is off. */}
      <SettingRow
        icon={iconNoTimer}
        label={m.settings_no_timer()}
        note={m.settings_no_timer_note()}
        on={!settings().timer}
        onToggle={press(() => change({ timer: !settings().timer }))}
      />
    </>
  );
}
