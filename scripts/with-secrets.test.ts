import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const script = join(import.meta.dir, "with-secrets.sh");

test("a plain .env runs the command without sops", () => {
  const folder = mkdtempSync(join(tmpdir(), "laris-secrets-"));
  writeFileSync(join(folder, ".env"), "GOOGLE_CLIENT_ID=\n");
  const run = Bun.spawnSync(["sh", script, "echo", "ran"], { cwd: folder });
  expect(run.stdout.toString()).toBe("ran\n");
});

// The repository is public, so a value typed in by hand must not be committed.
test("no secret in .enc.env is in plain text", () => {
  const lines = readFileSync(join(import.meta.dir, "../.enc.env"), "utf8").split("\n");
  const secrets = lines.filter((line) =>
    /^(GOOGLE_CLIENT_ID|GOOGLE_CLIENT_SECRET|COOKIE_KEY)=/.test(line),
  );
  expect(secrets).toHaveLength(3);
  for (const line of secrets) {
    // The name only, so that a failure does not print the value.
    expect({ name: line.split("=")[0], safe: /=(ENC\[.*\])?$/.test(line) }).toMatchObject({
      safe: true,
    });
  }
});
