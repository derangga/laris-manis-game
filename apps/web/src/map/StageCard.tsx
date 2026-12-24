import type { Drawing } from "@laris/art/format";
import { iconClose } from "@laris/art/screen-icons";
import { star, starGold } from "@laris/art/stars";
import type { Best } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createUniqueId, Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { starNeeds } from "./stages";

const ABOUT = {
  "1-1": m.card_about_1_1,
  "1-2": m.card_about_1_2,
  "1-3": m.card_about_1_3,
  "1-4": m.card_about_1_4,
} satisfies Record<StageId, () => string>;

const LINE = {
  1: m.card_serve,
  2: m.card_serve,
  3: m.card_serve_recount,
  gold: m.card_serve_clean,
};

function Award(props: { drawing: Drawing; size: number }) {
  return (
    <Art
      drawings={[props.drawing]}
      style={{ width: `${props.size}px`, height: `${props.size}px` }}
    />
  );
}

// What each star of a stage needs.
export function StageCard(props: {
  stage: StageId;
  best: Best | undefined;
  scale: number;
  onStart: () => void;
  onClose: () => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();
  const aboutId = createUniqueId();

  return (
    <Dialog
      class="map-card"
      labelledBy={titleId}
      describedBy={aboutId}
      scale={props.scale}
      onClose={() => props.onClose()}
    >
      {(close) => (
        <>
          <h2 id={titleId} class="map-card-title">
            {m.stage_warung({ stage: props.stage })}
          </h2>
          <p id={aboutId} class="map-card-about">
            {ABOUT[props.stage]()}
          </p>
          <ul class="map-card-lines">
            {starNeeds(props.stage, props.best).map(({ award, customers, done }) => (
              <li>
                <span
                  class="map-card-stars"
                  role="img"
                  aria-label={award === "gold" ? m.gold_star() : m.card_stars({ count: award })}
                >
                  <Show when={award !== "gold"} fallback={<Award drawing={starGold} size={30} />}>
                    {Array.from({ length: award === "gold" ? 0 : award }, () => (
                      <Award drawing={star(25)} size={25} />
                    ))}
                  </Show>
                </span>
                <span class="map-card-line">{LINE[award]({ count: customers })}</span>
                <Show when={done}>
                  <svg
                    class="map-card-check"
                    viewBox="0 0 28 28"
                    width="28"
                    height="28"
                    role="img"
                    aria-label={m.card_done()}
                  >
                    <circle
                      cx="14"
                      cy="14"
                      r="12"
                      fill="var(--patience-good)"
                      stroke="var(--ink)"
                      stroke-width="3"
                    />
                    <path
                      d="M8.5 14.5L12.5 18.5L20 10.5"
                      fill="none"
                      stroke="var(--paper)"
                      stroke-width="3.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </Show>
              </li>
            ))}
          </ul>
          <Button onClick={press(() => props.onStart())}>{m.start()}</Button>
          {/* Last in the card, so Tab reaches Mulai first. */}
          <button
            type="button"
            class="lm lm-quiet lm-quiet-icon map-card-close"
            aria-label={m.close()}
            onClick={press(close)}
          >
            <Art drawings={[iconClose]} style={{ width: "24px", height: "24px" }} />
          </button>
        </>
      )}
    </Dialog>
  );
}
