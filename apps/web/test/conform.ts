// Checks that the code does what Account.tla says: random runs of the real account.ts and save.ts, and
// each has to be a run that the model allows. `bun run verify` runs it. A number runs more of them.
import { createRandom } from "@laris/game/random";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createPhone } from "./phone";

const RUNS = Number(process.argv[2] ?? 500);
const STEPS = 50;
// As many as the model has (Account.run.cfg).
const STARS = 8;
const specs = join(import.meta.dir, "../../../specs");
const logs = mkdtempSync(join(tmpdir(), "laris-conform-"));
const seen = new Map<string, number>();

for (let seed = 1; seed <= RUNS; seed++) {
  const draw = createRandom(seed, 0);
  const phone = createPhone();
  const order: Array<string> = [];
  let star = 1;
  for (let i = 0; i < STEPS; i++) {
    const steps = phone
      .may(`s${star}`)
      .filter(([action]) => star <= STARS || (action !== "Shift" && action !== "OtherPhone"));
    const step = steps[draw([0, steps.length - 1])]!;
    if (step[2] === `s${star}`) {
      star++;
    }
    order.push(step.join(" "));
    await phone.step(step);
  }
  for (const { action } of phone.log) {
    seen.set(action ?? "", (seen.get(action ?? "") ?? 0) + 1);
  }
  const log = join(logs, `${seed}.jsonl`);
  writeFileSync(log, phone.log.map((line) => JSON.stringify(line)).join("\n"));
  const { exitCode, stdout, stderr } = Bun.spawnSync([
    "everystate",
    "conform",
    "-trace",
    log,
    "-config",
    join(specs, "Account.run.cfg"),
    join(specs, "Account.tla"),
  ]);
  if (exitCode !== 0) {
    console.error(`Seed ${seed}: the code did what Account.tla does not allow.`);
    console.error(`${order.join(", ")}\n\n${stdout.toString()}${stderr.toString()}`);
    process.exit(1);
  }
}
console.log(`${RUNS} runs of ${STEPS} steps are all runs that Account.tla allows.`);
console.log([...seen].map(([action, times]) => `${action || "start"} ${times}`).join(", "));
