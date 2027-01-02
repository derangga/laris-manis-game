import type { Outcome } from "@laris/game/progress";
import { isStageId, STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { createSignal, Show } from "solid-js";
import { ClosedScreen } from "../../result/ClosedScreen";
import { ResultScreen } from "../../result/ResultScreen";
import { loadView } from "../../shift/view";
import { loadSet, Play } from "../../shift/Play";
import { outcomeFor } from "../outcomes";

const RESULTS = ["0", "1", "2", "3", "gold"];

// The page draws at once, so the set of the asked stage is loaded before it.
const asked = new URLSearchParams(location.search).get("stage") ?? "";
const child = new URLSearchParams(location.search).get("child") === "bimo" ? "bimo" : "tala";
if (isStageId(asked)) {
  await loadSet(asked, child);
  // A result opened alone looks like one after a shift.
  if (new URLSearchParams(location.search).has("result")) {
    await loadView(asked, child);
  }
}

export default function ShiftPage() {
  const query = new URLSearchParams(location.search);
  const stage = query.get("stage") ?? "";
  const seed = query.get("seed") ?? "";
  const timer = query.get("timer");
  const speed = Number(query.get("speed") ?? 1);
  const guide = query.get("guide");
  const result = query.get("result");
  const guided = Object.entries<Stage>(STAGES).flatMap(([id, one]) => (one.guided ? [id] : []));
  const findProblem = () => {
    if (!isStageId(stage)) {
      return `Unknown stage "${stage}". Use one of: ${Object.keys(STAGES).join(", ")}.`;
    }
    if (!/^\d+$/.test(seed) || !Number.isSafeInteger(Number(seed))) {
      return `Unknown seed "${seed}". Use a whole number, such as 42.`;
    }
    if (!(speed > 0 && speed <= 20)) {
      return `Unknown speed "${query.get("speed")}". Use a number above 0, up to 20, such as 4.`;
    }
    if (timer !== null && timer !== "off") {
      return `Unknown timer "${timer}". Use timer=off, or leave it out.`;
    }
    if (guide !== null && guide !== "on") {
      return `Unknown guide "${guide}". Use guide=on, or leave it out.`;
    }
    if (guide === "on" && !guided.includes(stage)) {
      return `No guide for stage ${stage}. Use guide=on with ${guided.join(" or ")}.`;
    }
    if (result !== null && !RESULTS.includes(result)) {
      return `Unknown result "${result}". Use one of: ${RESULTS.join(", ")}, or leave it out.`;
    }
    return undefined;
  };
  const problem = findProblem();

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
    guided: guide === "on",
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
  // Counted here, with no save, so that two fails bring Nenek's help.
  const [fails, setFails] = createSignal(0);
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
          fails={fails()}
          saved={0}
          onFinish={({ stars }) => {
            setFails((n) => (stars > 0 ? 0 : n + 1));
            // There is no save here, so no badge.
            return false;
          }}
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
