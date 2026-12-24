import type { Drawing } from "@laris/art/format";
import { nenek } from "@laris/art/nenek";
import { iconNoTimer, iconSmile } from "@laris/art/screen-icons";
import { createUniqueId } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import { createScreenScale } from "../ui/screen-scale";
import "./help-dialog.css";

// Nenek offers help after two fails in a row. Every answer is fine, so none is red.
export function HelpDialog(props: {
  onNoTimer: () => void;
  onPatient: () => void;
  onNoThanks: () => void;
  // Escape.
  onClose: () => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();
  const scale = createScreenScale();

  const row = (icon: Drawing, name: string, note: string, choose: () => void) => (
    <button type="button" class="lm lm-quiet help-row" onClick={press(choose)}>
      <Art drawings={[icon]} style={{ width: "32px", height: "32px" }} />
      <span>
        <b>{name}</b>
        <small>{note}</small>
      </span>
    </button>
  );

  return (
    <Dialog
      class="help-dialog"
      labelledBy={titleId}
      scale={scale()}
      onClose={() => props.onClose()}
    >
      {() => (
        <>
          <Art drawings={[nenek]} class="help-nenek" />
          <h2 id={titleId} class="lm-dialog-title">
            {m.help_title()}
          </h2>
          {row(iconNoTimer, m.settings_no_timer(), m.help_no_timer_note(), () => props.onNoTimer())}
          {row(iconSmile, m.help_patient(), m.help_patient_note(), () => props.onPatient())}
          <QuietButton onClick={press(() => props.onNoThanks())}>{m.help_no_thanks()}</QuietButton>
        </>
      )}
    </Dialog>
  );
}
