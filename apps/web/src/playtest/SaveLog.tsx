// The tester's button on the map. Saves the list as a file on this device; nothing is sent.
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import { fileName, toCsv } from "./csv";
import { events } from "./playtest";
import "./save-log.css";

function saveLog() {
  const name = fileName(prompt(m.playtest_number()));
  if (!name) {
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([toCsv(events)], { type: "text/csv" }));
  link.download = name;
  link.click();
  // Not at once, or Safari may lose the file.
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

export function SaveLog() {
  const press = tapGuard();
  return (
    <div class="lm playtest-save">
      <QuietButton onClick={press(saveLog)}>{m.playtest_save()}</QuietButton>
    </div>
  );
}
