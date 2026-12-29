import { expect, mock, test } from "bun:test";
import { customerAt } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { loadDrawings, loadSet, setFor } from "./load";

// Run from the root, bun test reads no JSX setting and would take the drawer for React's.
// And it has no address of a page, which the look is read from.
await mock.module("../shift/view", () => ({ asked2d: false }));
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
await mock.module("./bread/flat-art", () => ({ flatBreadArt: {}, FlatTiers: () => null }));
await mock.module("./bread/solid-art", () => ({ solidBreadArt: {}, PICTURES: {} }));
await mock.module("./basket/solid-art", () => ({ solidBasketArt: {}, PICTURES: [] }));
await mock.module("./deal/art", () => ({ dealArt: {}, PICTURES: [] }));
await mock.module("./deal/DealView", () => ({ DealView: () => null }));
await mock.module("./deal/DealBlocks", () => ({ DealBlocks: () => null }));
await mock.module("./deal/Rush", () => ({ DealBubble: () => null }));
await mock.module("./basket/flat-art", () => ({ flatBasketArt: {} }));
await mock.module("./branch/art", () => ({ branchArt: {}, PICTURES: [] }));
await mock.module("./branch/BranchView", () => ({ BranchView: () => null }));
await mock.module("./branch/Bubble", () => ({ BranchBubble: () => null }));
await mock.module("../map/SoonGate", () => ({ SoonGate: () => null }));

test("the set of the market has no drawings until the flat look asks for them", async () => {
  const set = await loadSet("2-1");
  expect(set.shop).toBeUndefined();
  expect(set.goods.banana?.drawing).toBeUndefined();
  expect(set.change?.art).toBeUndefined();
  await loadDrawings("2-1");
  expect(setFor("2-1")?.shop).toBeDefined();
  // The next stage has them too.
  expect((await loadSet("2-2")).shop).toBeDefined();
});

test("the orders of the later worlds have no pictures until the flat look asks", async () => {
  for (const stage of ["3-4", "4-1"] as const) {
    const set = await loadSet(stage);
    expect([set.shop, set.order?.art, set.order?.gift, set.order?.belt]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(set.closedSign).toBeDefined();
    await loadDrawings(stage);
    expect(setFor(stage)?.order?.art).toBeDefined();
  }
});

test("every stage with a flat look has its goods and customers in the set of its world", async () => {
  // Worlds 5 and 6 are only 3D.
  const stages = (Object.keys(STAGES) as Array<StageId>).filter((stage) => !/^[56]-/.test(stage));
  for (const stage of stages) {
    await loadDrawings(stage);
    const set = await loadSet(stage);
    expect(setFor(stage)).toBe(set);
    for (const [kind] of STAGES[stage].prices) {
      expect(set.goods[kind]?.drawing).toBeDefined();
    }
    for (let index = 0; index < 16; index++) {
      expect(set.people?.[customerAt(stage, 1, index).regular]).toBeDefined();
    }
  }
});

test("the set of the hypermarket has an order and no flat look", async () => {
  const set = await loadSet("5-1");
  expect([set.color, set.shop, set.drawings, set.order?.art]).toEqual([
    "orange",
    undefined,
    undefined,
    undefined,
  ]);
  expect(set.order?.solidArt).toBeDefined();
});

test("the button of two notes says so", async () => {
  const { change } = await loadSet("5-4");
  const label = (payment: number) =>
    change?.takeLabel({ ...customerAt("5-4", 1, 0), payment: money(payment) });
  expect([label(100), label(150), label(200)].map(String)).toEqual([
    "Ambil uang 100",
    "Ambil uang 150, dua lembar",
    "Ambil uang 200, dua lembar",
  ]);
});

test("the set of the branches says the discount, and each note handed over", async () => {
  const set = await loadSet("6-1");
  expect([set.color, set.shop, set.order?.art]).toEqual(["sogan", undefined, undefined]);
  expect(set.change?.sign("6-1")).toBe("Bandung 6-1");
  const label = (payment: number) =>
    set.change?.takeLabel({ ...customerAt("6-1", 1, 0), payment: money(payment) });
  expect([label(100), label(200)].map(String)).toEqual([
    "Ambil uang 100",
    "Ambil uang 200, 2 lembar",
  ]);
  // Plain words for a percentage, and the answer only after a third miss.
  const customer = customerAt("6-1", 7, 0);
  const help = (misses: number) => set.order?.help({ ...customer, misses }, true);
  expect(help(0)).toBeUndefined();
  expect(help(2)).toEqual({ kind: "hint", text: "Coba lagi, ya." });
  expect(help(3)).toEqual({ kind: "hint", text: "Ketik 15, ya!" });
});

test("each sum of boxes says what it counts", async () => {
  const set = await loadSet("6-2");
  expect(set.change?.sign("6-2")).toBe("Yogyakarta 6-2");
  const customer = customerAt("6-2", 1, 0);
  const count = customer.items[0]?.count ?? 0;
  const labels = [0, 1, 2, 3].map((line) =>
    String(
      set.order?.receipt({ ...customer, line }, "", "typing", { packing: false, closed: false })
        .label,
    ),
  );
  expect(labels).toEqual([
    `${Math.floor(count / 10)} kotak`,
    `${count % 10} buah`,
    "Jumlah",
    "Jumlah",
  ]);
});
