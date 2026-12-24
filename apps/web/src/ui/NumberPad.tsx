import { For } from "solid-js";
import { m } from "../paraglide/messages.js";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"] as const;
export type PadKey = (typeof KEYS)[number];

export function NumberPad(props: { canCheck: boolean; onKey: (key: PadKey) => void }) {
  return (
    <div class="lm lm-pad">
      <For each={KEYS}>
        {(key) => (
          <button
            type="button"
            class={["lm-key", { "lm-key-del": key === "del", "lm-key-ok": key === "ok" }]}
            aria-label={
              key === "del" ? m.key_delete_label() : key === "ok" ? m.key_ok_label() : undefined
            }
            disabled={key === "ok" && !props.canCheck}
            onClick={() => props.onKey(key)}
          >
            {key === "del" ? m.key_delete() : key === "ok" ? m.key_ok() : key}
          </button>
        )}
      </For>
    </div>
  );
}
