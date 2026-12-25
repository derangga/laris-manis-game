import { expect, test } from "bun:test";
import { customerAt } from "@laris/game/customer";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { loadSet, setFor } from "./load";

test("every stage has its goods and customers in the set of its world", async () => {
  for (const stage of Object.keys(STAGES) as Array<StageId>) {
    const set = await loadSet(stage);
    expect(setFor(stage)).toBe(set);
    for (const [kind] of STAGES[stage].prices) {
      expect(set.goods[kind]).toBeDefined();
    }
    for (let index = 0; index < 16; index++) {
      expect(set.people[customerAt(stage, 1, index).regular]).toBeDefined();
    }
  }
});
