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

test("slow in World 1: its next shifts are 2D, and World 5 is light", async () => {
  const view = await visit();
  await view.loadView("1-1");
  expect(drawnBy(view, "1-1")).toBe("1");
  await view.dropSolid();
  await view.loadView("1-1");
  expect(drawnBy(view, "1-1")).toBe("flat");
  expect(view.lightFor("1-1")).toBe(false);
  await view.loadView("5-1");
  expect(drawnBy(view, "5-1")).toBe("5");
  expect(view.lightFor("5-1")).toBe(true);
});

test("slow in World 5: no 2D look then, World 5 goes on light, and World 1 is 2D", async () => {
  const view = await visit();
  await view.loadView("5-1");
  expect(drawnBy(view, "5-1")).toBe("5");
  expect(view.lightFor("5-1")).toBe(false);
  expect(await rejection(view.dropSolid())).toBe("Error");
  expect(asked).toEqual(["model 5"]);
  expect(view.lightFor("5-1")).toBe(true);
  expect(view.endOf("5-1")).toBeDefined();
  await view.loadView("1-1");
  // Asked twice, and downloaded once.
  expect(asked).toEqual(["model 5", "flat 1-1", "flat 1-1"]);
  expect(drawnBy(view, "1-1")).toBe("flat");
  await view.loadView("5-2");
  expect(drawnBy(view, "5-1")).toBe("5");
  expect(asked).toEqual(["model 5", "flat 1-1", "flat 1-1", "model 5"]);
});

test("a late model: World 1 goes 2D after 4 s, and World 5 waits", async () => {
  jest.useFakeTimers();
  try {
    const view = await visit();
    model = "late";
    let opened = false;
    const opening = view.loadView("5-1").then(() => (opened = true));
    // The import of the village is not on the fake clock.
    while (asked.length === 0) {
      await Promise.resolve();
    }
    jest.advanceTimersByTime(60_000);
    await Promise.resolve();
    expect(opened).toBe(false);
    arrive();
    await opening;
    expect(drawnBy(view, "5-1")).toBe("5");

    const one = view.loadView("1-1");
    while (asked.length === 1) {
      await Promise.resolve();
    }
    jest.advanceTimersByTime(4000);
    await one;
    expect(asked).toEqual(["model 5", "model 1", "flat 1-1"]);
    arrive();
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
  const first = view.loadView("1-1");
  while (asked.length === 0) {
    await Promise.resolve();
  }
  const arriveFirst = arrive;
  model = "in";
  await view.loadView("5-1");
  arriveFirst();
  await first;
  expect(freed).toEqual(["1"]);
  expect(asked).toEqual(["model 1", "model 5", "flat 1-1"]);
  expect(drawnBy(view, "5-1")).toBe("5");
});

test("a model that does not download rejects, and the next try loads it", async () => {
  const view = await visit();
  model = "missing";
  expect(await rejection(view.loadView("5-1"))).toBe("Error");
  model = "in";
  await view.loadView("5-1");
  expect(drawnBy(view, "5-1")).toBe("5");
  expect(asked).toEqual(["model 5", "model 5"]);
});

test("without WebGL2 World 5 cannot be drawn, and asks for no model", async () => {
  const view = await visit("", false);
  expect(await rejection(view.loadView("5-1"))).toBe("CannotDraw");
  expect(asked).toEqual([]);
});

test("a shader that does not build: World 5 cannot be drawn, until it can", async () => {
  const view = await visit();
  draws = false;
  expect(await rejection(view.loadView("5-1"))).toBe("CannotDraw");
  draws = true;
  await view.loadView("5-1");
  expect(drawnBy(view, "5-1")).toBe("5");
  // The memory of the first one was given back.
  expect(asked).toEqual(["model 5", "model 5"]);
});

test("the address of 2D still draws World 5 in 3D", async () => {
  const view = await visit("?look=2d");
  await view.loadView("1-1");
  expect(drawnBy(view, "1-1")).toBe("flat");
  await view.loadView("5-1");
  expect(drawnBy(view, "5-1")).toBe("5");
  expect(asked).toEqual(["flat 1-1", "model 5"]);
});
