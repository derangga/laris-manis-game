import { For } from "solid-js";
import { m } from "../paraglide/messages.js";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"] as const;
export type PadKey = (typeof KEYS)[number];

const WORDS: Partial<Record<PadKey, () => string>> = { del: m.key_delete, ok: m.key_ok };
const LABELS: Partial<Record<PadKey, () => string>> = {
  del: m.key_delete_label,
  ok: m.key_ok_label,
};

export function NumberPad(props: {
  canCheck: boolean;
  onKey: (key: PadKey) => void;
  // What Hapus and Oke do while the drawer is open.
  labels?: Partial<Record<PadKey, string>> | undefined;
}) {
  // A disabled button still gets pointer events.
  const press = (key: PadKey, button: HTMLButtonElement) => {
    if (!button.disabled) {
      props.onKey(key);
    }
  };
  return (
    <div class="lm lm-pad">
      <For each={KEYS}>
        {(key) => (
          <button
            type="button"
            class={["lm-key", { "lm-key-del": key === "del", "lm-key-ok": key === "ok" }]}
            aria-label={props.labels?.[key] ?? LABELS[key]?.()}
            disabled={key === "ok" && !props.canCheck}
            // On pointerdown, because a second finger gets no click. A keyboard or a screen
            // reader only clicks, with no count.
            onPointerDown={(event) => {
              if (event.button === 0) {
                press(key, event.currentTarget);
              }
            }}
            // A tapped key takes no focus, so a later Enter does not type it again.
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              if (event.detail === 0) {
                press(key, event.currentTarget);
              }
            }}
          >
            {WORDS[key]?.() ?? key}
          </button>
        )}
      </For>
    </div>
  );
}
