import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

test("the first migration is the SQL of the database design", () => {
  const section = read("../../../docs/database-design.md").split("## 2. D1 tables")[1]!;
  expect(read("../migrations/0001_init.sql")).toBe(section.split("```sql\n")[1]!.split("```")[0]!);
});
