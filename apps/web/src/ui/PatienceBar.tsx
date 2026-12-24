import { m } from "../paraglide/messages.js";

// The mouth changes with the color, so the face also reads without color.
const MOUTHS = {
  good: "M8.5 15.5C10.5 19 15.5 19 17.5 15.5",
  mid: "M9 17H17",
  low: "M8.5 18.5C10.5 15.5 15.5 15.5 17.5 18.5",
};

const SAID = { good: m.patience_good, mid: m.patience_mid, low: m.patience_low };

// `value` is 100 to 0.
export const patienceLevel = (value: number) => {
  if (value > 50) {
    return "good";
  }
  return value > 25 ? "mid" : "low";
};

export function PatienceBar(props: {
  /** 100 to 0. */
  value: number;
  /** 72px wide, for a small phone. */
  small?: boolean;
}) {
  const level = () => patienceLevel(props.value);
  return (
    <div
      class={["lm lm-meter", { "lm-meter-small": props.small }]}
      role="img"
      aria-label={SAID[level()]()}
    >
      <div class="lm-meter-bar">
        <div
          class="lm-meter-fill"
          style={{ width: `${props.value}%`, background: `var(--patience-${level()})` }}
        />
      </div>
      <svg class="lm-meter-face" viewBox="0 0 26 26" width="26" height="26" aria-hidden="true">
        <circle cx="13" cy="13" r="11.5" fill="var(--smile)" stroke="var(--ink)" stroke-width="3" />
        <circle cx="9" cy="11" r="1.9" fill="var(--ink)" />
        <circle cx="17" cy="11" r="1.9" fill="var(--ink)" />
        <path
          d={MOUTHS[level()]}
          fill="none"
          stroke="var(--ink)"
          stroke-width="2.4"
          stroke-linecap="round"
        />
      </svg>
    </div>
  );
}
