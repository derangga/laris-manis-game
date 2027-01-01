// The real lint config, on bad lines in a copy of the repo's layout.
import { expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../../..", import.meta.url));

// Every line with BAD in it breaks one of the two rules, and no other line does.
const FILES = {
  "apps/web/src/probe.ts": `
export const a = () => fetch("/api/me"); // BAD
export const b = (id: string) => window.fetch(\`/api/profiles/\${id}\`); // BAD
export const c = () => fetch(location.origin + "/auth/signout"); // BAD
export const d = () => fetch(new URL("/api/me", location.origin)); // BAD
export const e = () => fetch(new Request("/auth/signout")); // BAD
export const f = () => fetch("/assets/village.glb");
export const g = () => fetch(new URL("./village.glb", import.meta.url));
`,
  "packages/protocol/src/probe.ts": `
import "./ids";
import "effect/Schema";
import "@laris/game/stages";
import "./../../worker/src/db"; // BAD
import "../game"; // BAD
import "alchemy"; // BAD
`,
};

test("finds a fetch to our API, and an import that protocol must not have", () => {
  const copy = mkdtempSync(join(tmpdir(), "laris-lint-"));
  try {
    cpSync(join(repo, "oxlint.config.ts"), join(copy, "oxlint.config.ts"));
    cpSync(join(repo, "tools/oxlint"), join(copy, "tools/oxlint"), { recursive: true });
    symlinkSync(join(repo, "node_modules"), join(copy, "node_modules"));
    for (const [path, code] of Object.entries(FILES)) {
      mkdirSync(dirname(join(copy, path)), { recursive: true });
      writeFileSync(join(copy, path), code);
    }
    const run = Bun.spawnSync(
      [join(repo, "node_modules/.bin/oxlint"), "--format=unix", ...Object.keys(FILES)],
      { cwd: copy },
    );
    const found = run.stdout
      .toString()
      .split("\n")
      .filter((line) => /no-api-fetch|no-restricted-imports/.test(line))
      .map((line) => line.split(":").slice(0, 2).join(":"));
    const bad = Object.entries(FILES).flatMap(([path, code]) =>
      code.split("\n").flatMap((line, i) => (line.includes("// BAD") ? [`${path}:${i + 1}`] : [])),
    );
    expect(new Set(found)).toEqual(new Set(bad));
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
