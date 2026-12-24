import { m } from "../paraglide/messages.js";

export function PauseButton(props: { onClick?: () => void }) {
  return (
    <button
      type="button"
      class="lm lm-pause"
      aria-label={m.pause()}
      onClick={() => props.onClick?.()}
    >
      <svg viewBox="0 0 20 20" width="20" height="20" fill="var(--ink)" aria-hidden="true">
        <rect x="3" y="2" width="5" height="16" rx="1.5" />
        <rect x="12" y="2" width="5" height="16" rx="1.5" />
      </svg>
    </button>
  );
}
