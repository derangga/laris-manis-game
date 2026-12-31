import { afterAll, beforeEach, expect, jest, mock, test } from "bun:test";
import type * as View from "./view";

// What the village and the 2D look were asked for, and how the next tries go.
let asked: Array<string> = [];
let model: "in" | "missing" | "late" = "in";
let draws = true;
let arrive = () => {};
// The worlds whose memory was given back.
let freed: Array<string> = [];

const solid = (world: string) => ({
  solid: { prepare: () => draws, free: () => freed.push(world) },
  world,
});
await mock.module("../village/village", () => ({
  loadSolid: async (world: string) => {
    asked.push(`model ${world}`);
    if (model === "missing") {
      throw new Error("A model did not load");
    }
    if (model === "late") {
      await new Promise<void>((resolve) => {
        arrive = resolve;
      });
    }
    return solid(world);
  },
  fetchWorld: async () => {},
}));
await mock.module("./flat", () => ({
  flat: { world: "flat" },
  loadDrawings: async (stage: string) => {
    asked.push(`flat ${stage}`);
  },
}));

const before = { location: globalThis.location, window: globalThis.window };
afterAll(() => {
  Object.assign(globalThis, before);
});

// A new visit, as the module keeps what it learned.
let visits = 0;
const visit = async (address = "", webgl = true): Promise<typeof View> => {
  Object.assign(globalThis, {
    location: { search: address },
    window: webgl ? { WebGL2RenderingContext: true } : {},
  });
  return import(`./view?visit=${visits++}`) as Promise<typeof View>;
};
// The name of the error that `work` rejects with.
const rejection = async (work: Promise<void>) => {
  try {
    await work;
    return "nothing";
  } catch (error) {
    return String(error).split(":")[0];
  }
};
const drawnBy = (view: typeof View, stage: "1-1" | "5-1") =>
  (view.viewFor(stage) as unknown as { world: string }).world;

beforeEach(() => {
  asked = [];
  model = "in";
  draws = true;
  freed = [];
});

test("slow in World 1: it stays 3D, and every later shift starts light", async () => {
  const view = await visit();
  await view.loadView("1-1");
  expect(drawnBy(view, "1-1")).toBe("1");
  expect(view.lightFor("1-1")).toBe(false);
  view.slowDown();
  expect(view.lightFor("1-1")).toBe(true);
  await view.loadView("1-1");
  expect(drawnBy(view, "1-1")).toBe("1");
  await view.loadView("5-1");
  expect(drawnBy(view, "5-1")).toBe("5");
  expect(view.lightFor("5-1")).toBe(true);
  expect(view.endOf("5-1")).toBeDefined();
  expect(asked).toEqual(["model 1", "model 5"]);
});

test("a late model is waited for, in World 1 as in World 5", async () => {
  jest.useFakeTimers();
  try {
    const view = await visit();
    model = "late";
    for (const stage of ["1-1", "5-1"] as const) {
      const before = asked.length;
      let opened = false;
      const opening = view.loadView(stage).then(() => (opened = true));
      // The import of the village is not on the fake clock.
      while (asked.length === before) {
        await Promise.resolve();
      }
      jest.advanceTimersByTime(60_000);
      await Promise.resolve();
      expect(opened).toBe(false);
      arrive();
      await opening;
      expect(drawnBy(view, stage)).toBe(stage[0]!);
    }
    expect(asked).toEqual(["model 1", "model 5"]);
  } finally {
    jest.useRealTimers();
  }
});

test("a model that arrives after a 2D stage opened is freed", async () => {
  const view = await visit("?look=2d");
  await view.loadView("1-1");
  model = "late";
  const opening = rejection(view.loadView("5-1"));
  while (asked.length === 1) {
    await Promise.resolve();
  }
  view.viewFor("1-1");
  arrive();
  // Whoever waited for it has no view, as before.
  expect(await opening).toBe("Error");
  expect(freed).toEqual(["5"]);
});

test("a model that arrives after a newer world was asked for is freed", async () => {
  const view = await visit();
  model = "late";
  const first = rejection(view.loadView("1-1"));
  while (asked.length === 0) {
    await Promise.resolve();
  }
  const arriveFirst = arrive;
  model = "in";
  await view.loadView("5-1");
  arriveFirst();
  // Whoever waited for it has no view.
  expect(await first).toBe("Error");
  expect(freed).toEqual(["1"]);
  expect(asked).toEqual(["model 1", "model 5"]);
  expect(drawnBy(view, "5-1")).toBe("5");
});

test.each(["1-1", "5-1"] as const)(
  "a model of %s that does not download rejects, and the next try loads it",
  async (stage) => {
    const view = await visit();
    model = "missing";
    expect(await rejection(view.loadView(stage))).toBe("Error");
    model = "in";
    await view.loadView(stage);
    expect(drawnBy(view, stage)).toBe(stage[0]!);
    expect(asked).toEqual([`model ${stage[0]}`, `model ${stage[0]}`]);
  },
);

test.each(["1-1", "5-1"] as const)(
  "without WebGL2 %s cannot be drawn, and asks for no model",
  async (stage) => {
    const view = await visit("", false);
    expect(await rejection(view.loadView(stage))).toBe("CannotDraw");
    expect(asked).toEqual([]);
  },
);

test.each(["1-1", "5-1"] as const)(
  "a shader that does not build: %s cannot be drawn, until it can",
  async (stage) => {
    const view = await visit();
    draws = false;
    expect(await rejection(view.loadView(stage))).toBe("CannotDraw");
    draws = true;
    await view.loadView(stage);
    expect(drawnBy(view, stage)).toBe(stage[0]!);
    // The memory of the first one was given back.
    expect(asked).toEqual([`model ${stage[0]}`, `model ${stage[0]}`]);
  },
);

test("the address of 2D draws World 1 in 2D, even without WebGL2, and World 5 in 3D", async () => {
  const view = await visit("?look=2d", false);
  expect(view.flatFor("1-1")).toBe(true);
  expect(view.flatFor("5-1")).toBe(false);
  await view.loadView("1-1");
  expect(drawnBy(view, "1-1")).toBe("flat");
  view.slowDown();
  expect(view.lightFor("1-1")).toBe(false);
  const three = await visit("?look=2d");
  await three.loadView("5-1");
  expect(drawnBy(three, "5-1")).toBe("5");
  expect(asked).toEqual(["flat 1-1", "model 5"]);
});
