import { expect, mock, test } from "bun:test";
import { customerAt, shells } from "@laris/game/customer";
import type { Item } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { priceSaid } from "../shift/help";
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
await mock.module("./branch/City", () => ({ City: () => null }));
await mock.module("./branch/BranchView", () => ({ BranchView: () => null }));
await mock.module("./branch/BranchBlocks", () => ({ BranchBlocks: () => null }));
await mock.module("./branch/Bubble", () => ({ BranchBubble: () => null }));
await mock.module("./branch/ProfitReport", () => ({
  ProfitBubble: () => null,
  ProfitReport: () => null,
}));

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
  // Words for a percentage, and the answer only after a third miss.
  const customer = customerAt("6-1", 7, 0);
  const help = (misses: number) => set.order?.help({ ...customer, misses }, true);
  expect(help(0)).toBeUndefined();
  expect(help(2)).toEqual({ kind: "own", text: "Setengah 60 itu 30. Lalu setengah lagi." });
  expect(help(3)).toMatchObject({ kind: "own", text: "Ketik 15, ya!" });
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

test("no receipt, help or order gives the price in coins before the sum of its shells", async () => {
  const set = await loadSet("6-3");
  expect(set.change?.sign("6-3")).toBe("Bali 6-3");
  expect(set.change?.sign("6-4")).toBe("Jakarta 6-4");
  const first = customerAt("6-3", 1, 0);
  // 4 bracelets at 40 shells, which is 8 each.
  const customer = {
    ...first,
    items: [
      { kind: "gelang" as const, price: money(8), shells: shells(40), count: 4, revealed: true },
      { kind: "kain" as const, price: money(60), revealed: true },
    ],
  };
  const receipt = (line: number) =>
    set.order?.receipt({ ...customer, line }, "", "typing", { packing: false, closed: false });
  const help = (misses: number) => set.order?.help({ ...customer, misses }, true);
  const said = set.order?.said({ index: 0, customer } as never);
  expect(String(said)).toBe("4\u00A0gelang, Bli!");
  expect([String(receipt(0)?.label), String(receipt(1)?.label)]).toEqual(["Harga", "Jumlah"]);
  expect(JSON.stringify([said, receipt(0), help(2)])).not.toMatch(/\b8\b/);
  expect(JSON.stringify(receipt(0))).toContain("40 : 5 =");
  expect(help(2)).toEqual({ kind: "own", text: "Tiap 5 kerang jadi 1. Ada berapa kali 5?" });
  // The third miss shows the answer, as everywhere.
  expect(help(3)).toEqual({ kind: "own", drawing: { shells: 40 }, text: "Ketik 8, ya!" });
});

test("a scan says what the button says, so never the price in coins of one in shells", async () => {
  const bracelets = { kind: "gelang", price: money(8), shells: shells(40), count: 4 } as const;
  const jacket = { kind: "jaket", price: money(80), percent: 25 } as const;
  const said = async (stage: StageId, item: Omit<Item, "revealed">) =>
    String(priceSaid(await loadSet(stage), { ...item, revealed: false }));
  expect(await said("6-3", bracelets)).toBe("4 gelang, harga satu 40 kerang");
  expect(await said("6-1", jacket)).toBe("jaket, harga 80, diskon 25%");
  // The other worlds say the name and the price.
  expect(await said("1-1", { kind: "egg", price: money(3) })).toBe("Telur, harga 3");
});

test("the set of the branches has a map with its cities, and a tip for each", async () => {
  const set = await loadSet("6-4");
  const stages = ["6-1", "6-2", "6-3", "6-4"] as const;
  expect(set.map?.world.stages).toEqual(stages);
  expect(stages.map((stage) => set.map?.stageName(stage))).toEqual([
    "Bandung 6-1",
    "Yogyakarta 6-2",
    "Bali 6-3",
    "Jakarta 6-4",
  ]);
  expect(stages.map((stage) => set.tips?.closed(stage))).toEqual([
    "Hitung potongannya dulu, ya.",
    "Hitung kotaknya dulu, ya.",
    "Ingat, 5 kerang jadi 1.",
    "Satu-satu saja, pasti bisa.",
  ]);
  expect(set.badge?.title()).toBe("Jagoan Cabang!");
  // No word here says that the first warung is still open, or names the sign of 6-4.
  const words = [
    set.map?.title(),
    set.map?.gate.name(),
    set.map?.badge.label(),
    ...stages.flatMap((stage) => [set.map?.about[stage]?.(), set.map?.cities?.[stage]?.()]),
  ];
  expect(words.join(" ")).not.toMatch(/warung|Laris Manis/i);
});
