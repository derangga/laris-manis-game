import { expect, mock, test } from "bun:test";
import { customerAt } from "@laris/game/customer";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { loadSet, setFor } from "./load";

// Run from the root, bun test reads no JSX setting and would take the drawer for React's.
await mock.module("./change/ChangeView", () => ({ ChangeView: () => null, coins: () => null }));
await mock.module("./change/ChangeBlocks", () => ({ ChangeBlocks: () => null }));
await mock.module("./bread/BreadView", () => ({ BreadView: () => null }));
await mock.module("./order/Bubble", () => ({ OrderBubble: () => null }));
await mock.module("./order/dots", () => ({ dots: () => null }));
await mock.module("./basket/BeltView", () => ({ BeltView: () => null }));
await mock.module("./basket/QueueView", () => ({ QueueView: () => null }));
await mock.module("./bread/WeddingCake", () => ({ WeddingCake: () => null }));
await mock.module("./bread/PackingView", () => ({ PackingView: () => null }));
await mock.module("./bread/NenekBlocks", () => ({ NenekBlocks: () => null }));
await mock.module("../map/SoonGate", () => ({ SoonGate: () => null }));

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
