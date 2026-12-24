import { iconAgain, iconMap } from "@laris/art/screen-icons";
import { createUniqueId } from "solid-js";
import { m } from "../paraglide/messages.js";
import { SettingsSwitches } from "../settings/SettingsSwitches";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import "./pause.css";

// The pause during a shift, with the settings at its right.
export function PauseDialog(props: {
  scale: number;
  // Lanjut or Escape.
  onContinue: () => void;
  onRestart: () => void;
  onMap: () => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();

  return (
    <Dialog
      class="shift-pause"
      labelledBy={titleId}
      scale={props.scale}
      onClose={() => props.onContinue()}
    >
      {(close) => (
        <>
          <h2 id={titleId} class="lm-dialog-title">
            {m.pause_title()}
          </h2>
          <div class="shift-pause-body">
            <div class="lm-pause-actions">
              <Button onClick={press(close)}>{m.next()}</Button>
              <QuietButton icon={iconAgain} onClick={press(() => props.onRestart())}>
                {m.restart()}
              </QuietButton>
              <QuietButton icon={iconMap} onClick={press(() => props.onMap())}>
                {m.map()}
              </QuietButton>
            </div>
            <div class="lm-pause-line" />
            <div class="lm-pause-settings">
              <SettingsSwitches />
            </div>
          </div>
        </>
      )}
    </Dialog>
  );
}
