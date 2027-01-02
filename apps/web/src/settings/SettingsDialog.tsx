// The settings from the title and the map, as SettingsScreen of the mockup.
import { iconBack, iconClose } from "@laris/art/screen-icons";
import { createUniqueId, Show } from "solid-js";
import { openAccount } from "../account/open";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { settingsReturned } from "./open";
import { isIPhone, runsFromHomeScreen } from "./phone";
import { SettingsSwitches } from "./SettingsSwitches";
import "./settings.css";

export function SettingsDialog(props: { scale: number; onClose: () => void }) {
  const press = tapGuard();
  const titleId = createUniqueId();
  const iPhone = isIPhone(navigator.userAgent);
  const homeScreen = runsFromHomeScreen(
    (query) => matchMedia(query).matches,
    (navigator as Navigator & { readonly standalone?: boolean }).standalone,
  );

  return (
    <Dialog
      class="settings"
      labelledBy={titleId}
      scale={props.scale}
      onClose={() => props.onClose()}
    >
      {(close) => (
        <>
          <div class="settings-head">
            <h2 id={titleId} class="lm-dialog-title">
              {m.settings_title()}
            </h2>
            <p class="settings-version">{m.settings_version({ version: __VERSION__ })}</p>
            <button
              type="button"
              class="lm lm-quiet lm-quiet-icon settings-close"
              aria-label={m.close()}
              onClick={press(close)}
            >
              <Art drawings={[iconClose]} style={{ width: "24px", height: "24px" }} />
            </button>
          </div>
          <SettingsSwitches />
          <Show when={iPhone}>
            <div class="settings-iphone">
              <p>{m.iphone_silent()}</p>
              <Show when={!homeScreen}>
                <p>{m.iphone_home()}</p>
              </Show>
            </div>
          </Show>
          <div class="settings-links">
            <a class="lm lm-quiet settings-link" href="/tentang">
              <span>{m.settings_about()}</span>
              <Art drawings={[iconBack]} style={{ width: "20px", height: "20px" }} />
            </a>
            <button
              type="button"
              class="lm lm-quiet settings-link"
              aria-haspopup="dialog"
              autofocus={settingsReturned()}
              onClick={press(openAccount)}
            >
              <span>{m.account_parents()}</span>
              <Art drawings={[iconBack]} style={{ width: "20px", height: "20px" }} />
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
