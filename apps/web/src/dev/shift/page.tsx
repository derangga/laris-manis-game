import { isStageId, STAGES } from "@laris/game/stages";
import { ShiftScreen } from "../../shift/ShiftScreen";

// #16 adds the clock, patience and the next customers.
const OPTIONS = { players: "solo", timer: false, patient: false, guided: false } as const;

export default function ShiftPage() {
  const query = new URLSearchParams(location.search);
  const stage = query.get("stage") ?? "";
  const seed = query.get("seed") ?? "";
  const problem = !isStageId(stage)
    ? `Unknown stage "${stage}". Use one of: ${Object.keys(STAGES).join(", ")}.`
    : !/^\d+$/.test(seed) || !Number.isSafeInteger(Number(seed))
      ? `Unknown seed "${seed}". Use a whole number, such as 42.`
      : undefined;

  if (problem !== undefined || !isStageId(stage)) {
    return (
      <main style={{ font: "18px system-ui, sans-serif", padding: "24px" }}>
        <p role="alert">{problem}</p>
        <a href="/dev/shift?stage=1-1&seed=42">/dev/shift?stage=1-1&seed=42</a>
      </main>
    );
  }
  return <ShiftScreen stage={stage} options={OPTIONS} seed={Number(seed)} />;
}
