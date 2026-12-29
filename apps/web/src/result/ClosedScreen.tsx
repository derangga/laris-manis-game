import { bagMissing, bagServed } from "@laris/art/closed";
import { iconMap } from "@laris/art/screen-icons";
import type { Outcome } from "@laris/game/progress";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { createUniqueId, onSettled } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { play, playMusic } from "../sound/sound";
import { setFor } from "../world/load";
import { Stall } from "./Stall";

const BOARD_TOP = [58, 66] as const;
// The night music fades in under the end of the `fail` effect, which lasts about 2 seconds.
const NIGHT_AFTER_MS = 1200;

// The end of a shift with too few customers. Nenek closes for the day.
export function ClosedScreen(props: {
  stage: StageId;
  outcome: Outcome;
  // The stars of the stage's world in the save. After onFinish they include the
  // shift that just ended, because #21 saves first.
  saved: number;
  onRetry: () => void;
  onMap: () => void;
}) {
  const textId = createUniqueId();
  const minimum = () => STAGES[props.stage].minimum;
  const needed = () => minimum() - props.outcome.served;
  onSettled(() => {
    playMusic(null);
    if (!document.hidden) {
      play("fail");
    }
    const night = setTimeout(() => playMusic("night"), NIGHT_AFTER_MS);
    return () => clearTimeout(night);
  });

  return (
    <Stall
      stage={props.stage}
      title={m.closed_title()}
      describedBy={textId}
      closing
      // A failed shift takes no coin out.
      jar={props.saved}
      served={props.outcome.served}
      line={setFor(props.stage)?.tips?.closed(props.stage) ?? m.closed_tip()}
      boardTop={BOARD_TOP}
      quiet={{ icon: iconMap, label: m.map(), onClick: () => props.onMap() }}
      action={{ label: m.try_again(), onClick: () => props.onRetry() }}
    >
      {(wide) => (
        <>
          <div
            class="result-bags"
            role="img"
            aria-label={m.bags_label({ served: props.outcome.served, needed: needed() })}
          >
            {Array.from({ length: minimum() }, (_, i) => (
              <Art
                drawings={[i < props.outcome.served ? bagServed : bagMissing]}
                style={{ width: `${wide() ? 56 : 48}px`, height: `${wide() ? 60 : 51}px` }}
              />
            ))}
          </div>
          <p id={textId} class="result-text">
            <b>{props.outcome.served}</b> {m.closed_served()}
            <br />
            <b>{m.closed_needed({ needed: needed() })}</b> {m.closed_to_pass()}
          </p>
        </>
      )}
    </Stall>
  );
}
