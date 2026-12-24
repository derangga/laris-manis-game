import { isStageId, STAGES } from "@laris/game/stages";
import { ShiftScreen } from "../../shift/ShiftScreen";

export default function ShiftPage() {
  const query = new URLSearchParams(location.search);
  const stage = query.get("stage") ?? "";
  const seed = query.get("seed") ?? "";
  const timer = query.get("timer");
  const speed = Number(query.get("speed") ?? 1);
  const problem = !isStageId(stage)
    ? `Unknown stage "${stage}". Use one of: ${Object.keys(STAGES).join(", ")}.`
    : !/^\d+$/.test(seed) || !Number.isSafeInteger(Number(seed))
      ? `Unknown seed "${seed}". Use a whole number, such as 42.`
      : !(speed > 0 && speed <= 20)
        ? `Unknown speed "${query.get("speed")}". Use a number above 0, up to 20, such as 4.`
        : timer !== null && timer !== "off"
          ? `Unknown timer "${timer}". Use timer=off, or leave it out.`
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
  return <ShiftScreen stage={stage} options={options} seed={Number(seed)} speed={speed} />;
}
