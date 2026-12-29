import type { Drawing } from "@laris/art/format";
import { iconBag } from "@laris/art/icons";
import { iconAgain } from "@laris/art/screen-icons";
import { star, starEmpty, starGold } from "@laris/art/stars";
import type { Outcome } from "@laris/game/progress";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { createUniqueId, onSettled, Show, untrack } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { play, playMusic } from "../sound/sound";
import { setFor } from "../world/load";
import { Stall } from "./Stall";

const BOARD_TOP = [84, 84] as const;

// A star pops in after the one before it (rules: Motion).
function PopStar(props: {
  drawing: Drawing;
  size: number;
  turn: number;
  order: number;
  onPop: () => void;
}) {
  return (
    <div
      class="result-star"
      style={{ "animation-delay": `${props.order * 0.22}s` }}
      onAnimationStart={() => props.onPop()}
    >
      <Art
        drawings={[props.drawing]}
        style={{
          width: `${props.size}px`,
          height: `${props.size}px`,
          transform: `rotate(${props.turn}deg)`,
        }}
      />
    </div>
  );
}

// The end of a passed shift.
export function ResultScreen(props: {
  stage: StageId;
  outcome: Outcome;
  // The stars of the stage's world in the save. After onFinish they include the
  // shift that just ended, because #21 saves first.
  saved: number;
  onContinue: () => void;
  onRetry: () => void;
}) {
  const starsId = createUniqueId();
  const rowsId = createUniqueId();
  // Stall needs it too, so it is in.
  const set = () => setFor(props.stage);
  const target = () => STAGES[props.stage].target;
  const stars = () => props.outcome.stars;
  const title = () => {
    if (stars() === 3) {
      return m.result_title_3();
    }
    if (stars() === 2) {
      return m.result_title_2();
    }
    return m.result_title_1();
  };
  // Cleared by a hidden page, so no chime comes late.
  let chiming = !document.hidden;
  // A turned or resized phone may pop a star again.
  const chimed = new Set<number>();
  const chime = (order: number) => {
    if (!chiming || chimed.has(order)) {
      return;
    }
    chimed.add(order);
    if (order === 3) {
      play("gold");
    } else if (order < stars()) {
      play("star", order);
    }
  };
  const hush = () => {
    if (document.hidden) {
      chiming = false;
    }
  };
  onSettled(() => {
    // The stars are heard alone.
    playMusic(null);
    document.addEventListener("visibilitychange", hush);
    // With reduced motion no star pops, so one sound stands for them all.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      chime(untrack(() => (props.outcome.gold ? 3 : stars() - 1)));
    }
    return () => document.removeEventListener("visibilitychange", hush);
  });
  const line = () => {
    if (props.outcome.gold) {
      return m.nenek_gold();
    }
    if (stars() === 3) {
      return m.nenek_three();
    }
    if (stars() === 2) {
      return set()?.tips?.two(props.stage) ?? m.nenek_two();
    }
    return m.nenek_one({ count: target() - props.outcome.served });
  };

  return (
    <Stall
      stage={props.stage}
      title={title()}
      describedBy={`${starsId} ${rowsId}`}
      party={stars() === 3}
      badge={props.outcome.gold}
      jar={props.saved || stars()}
      served={props.outcome.served}
      line={line()}
      boardTop={BOARD_TOP}
      quiet={{ icon: iconAgain, label: m.play_again(), onClick: () => props.onRetry() }}
      action={{ label: m.next(), onClick: () => props.onContinue() }}
    >
      {(wide) => (
        <>
          <div
            id={starsId}
            class="result-stars"
            role="img"
            aria-label={
              props.outcome.gold
                ? m.stars_label_gold({ stars: stars() })
                : m.stars_label({ stars: stars() })
            }
          >
            {[0, 1, 2].map((i) => {
              const [narrow, broad] = i === 1 ? [96, 104] : [76, 82];
              const size = () => (wide() ? broad : narrow);
              return (
                <PopStar
                  drawing={i < stars() ? star(size()) : starEmpty(size())}
                  size={size()}
                  turn={(i - 1) * 10}
                  order={i}
                  onPop={() => chime(i)}
                />
              );
            })}
          </div>
          <dl id={rowsId} class="result-rows">
            <div>
              <Art drawings={[iconBag]} style={{ width: "22px", height: "24px" }} />
              <dt>{m.result_served()}</dt>
              <dd>{m.result_count({ served: props.outcome.served, target: target() })}</dd>
            </div>
            <div>
              <Art drawings={[iconAgain]} style={{ width: "22px", height: "22px" }} />
              <dt>{m.result_recounts()}</dt>
              <dd>
                {props.outcome.wrongFirstTries
                  ? m.recounts_times({ count: props.outcome.wrongFirstTries })
                  : m.recounts_none()}
              </dd>
            </div>
          </dl>
          <Show when={props.outcome.gold}>
            <div
              class="result-gold"
              role="img"
              aria-label={m.gold_star()}
              style={{
                // Its right side reaches past the board.
                left: `${(wide() ? 420 : 344) - (wide() ? 112 : 88) * 0.62 - 4}px`,
                top: `${wide() ? -36 : -42}px`,
              }}
            >
              <PopStar
                drawing={starGold}
                size={wide() ? 112 : 88}
                turn={9}
                order={3}
                onPop={() => chime(3)}
              />
            </div>
          </Show>
        </>
      )}
    </Stall>
  );
}
