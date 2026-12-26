import { expect, test } from "bun:test";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { goodsPictures } from "./solid-pictures";

test("every good of World 4 has a picture", () => {
  const kinds = Object.entries<Stage>(STAGES)
    .filter(([id]) => id.startsWith("4-"))
    .flatMap(([, stage]) => stage.prices.map(([kind]) => kind));
  expect(kinds.length).toBeGreaterThan(0);
  const pictured: ReadonlyArray<string> = Object.keys(goodsPictures);
  expect(kinds.filter((kind) => !pictured.includes(kind))).toEqual([]);
});
