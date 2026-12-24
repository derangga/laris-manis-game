import { m } from "../paraglide/messages.js";
import "./label.css";

export function TestLabel() {
  return <p class="lm playtest-label">{m.test_label()}</p>;
}
