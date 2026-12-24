import type { Outcome } from "@laris/game/progress";
import { isStageId, STAGES, type StageId } from "@laris/game/stages";
import { createSignal, Show } from "solid-js";
import { ClosedScreen } from "../../result/ClosedScreen";
import { ResultScreen } from "../../result/ResultScreen";
import { Play } from "../../shift/Play";

const RESULTS = ["0", "1", "2", "3", "gold"];

// A shift of this stage that ends in the asked result.
function outcomeFor(stage: StageId, result: string): Outcome {
  const { minimum, target } = STAGES[stage];
  if (result === "0") return { served: minimum - 1, wrongFirstTries: 1, stars: 0, gold: false };
  if (result === "1") return { served: minimum, wrongFirstTries: 1, stars: 1, gold: false };
  if (result === "2") return { served: target, wrongFirstTries: 2, stars: 2, gold: false };
  const gold = result === "gold";
  return { served: target, wrongFirstTries: gold ? 0 : 1, stars: 3, gold };
}

export default function ShiftPage() {
  const query = new URLSearchParams(location.search);
  const stage = query.get("stage") ?? "";
  const seed = query.get("seed") ?? "";
  const timer = query.get("timer");
  const speed = Number(query.get("speed") ?? 1);
  const result = query.get("result");
  const problem = !isStageId(stage)
    ? `Unknown stage "${stage}". Use one of: ${Object.keys(STAGES).join(", ")}.`
    : !/^\d+$/.test(seed) || !Number.isSafeInteger(Number(seed))
      ? `Unknown seed "${seed}". Use a whole number, such as 42.`
      : !(speed > 0 && speed <= 20)
        ? `Unknown speed "${query.get("speed")}". Use a number above 0, up to 20, such as 4.`
        : timer !== null && timer !== "off"
          ? `Unknown timer "${timer}". Use timer=off, or leave it out.`
          : result !== null && !RESULTS.includes(result)
            ? `Unknown result "${result}". Use one of: ${RESULTS.join(", ")}, or leave it out.`
            : undefined;

  if (problem !== undefined || !isStageId(stage)) {
    return (
      <main style={{ font: "18px system-ui, sans-serif", padding: "24px" }}>
        <p role="alert">{problem}</p>
        <a href="/dev/shift?stage=1-1&seed=42">/dev/shift?stage=1-1&seed=42</a>
      </main>
    );
  }
  const options = {
    players: "solo",
    timer: timer !== "off",
    patient: false,
    guided: false,
  } as const;
  // The map comes with #21: here it is this page without the result.
  const toMap = () => {
    query.delete("result");
    location.search = query.toString();
  };
  // The result opened directly, until it is left for a shift.
  const [direct, setDirect] = createSignal(result === null ? undefined : outcomeFor(stage, result));
  const retry = () => {
    setDirect(undefined);
  };
  return (
    <Show
      when={direct()}
      keyed
      fallback={
        <Play
          stage={stage}
          options={options}
          // A new seed after a result that was opened directly.
          seed={result === null ? Number(seed) : undefined}
          speed={speed}
          saved={0}
          onFinish={() => {}}
          onMap={toMap}
        />
      }
    >
      {(outcome: Outcome) =>
        outcome.stars > 0 ? (
          <ResultScreen
            stage={stage}
            outcome={outcome}
            saved={0}
            onContinue={toMap}
            onRetry={retry}
          />
        ) : (
          <ClosedScreen stage={stage} outcome={outcome} saved={0} onRetry={retry} onMap={toMap} />
        )
      }
    </Show>
  );
}
