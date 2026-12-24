import { afterAll, beforeAll, expect, test } from "bun:test";
import { paintPath } from "./paint";

// Bun has no canvas, so this records what a context is told.
function recorder() {
  const calls: Array<Array<unknown>> = [];
  const gradient = {
    addColorStop: (...args: Array<unknown>) => calls.push(["addColorStop", ...args]),
  };
  // A canvas 100 wide, painted at twice the size.
  const real: Record<string, unknown> = {
    canvas: { width: 100 },
    getTransform: () => ({ a: 2, b: 0, c: 0, d: 2, e: 4, f: 6 }),
  };
  const context = new Proxy({} as CanvasRenderingContext2D, {
    get: (_, name: string) =>
      real[name] ??
      ((...args: Array<unknown>) => {
        calls.push([name, ...args]);
        return gradient;
      }),
    set: (_, name: string, value) => {
      calls.push([name, value]);
      return true;
    },
  });
  return { calls, context, names: () => calls.map(([name]) => name) };
}

const before = globalThis.Path2D;
beforeAll(() => {
  globalThis.Path2D = class {} as typeof Path2D;
});
afterAll(() => {
  globalThis.Path2D = before;
});

test("a plain fill is one fill", () => {
  const { context, names } = recorder();
  paintPath(context, { d: "M0 0H1V1Z", fill: "#fff" });
  expect(names()).toEqual(["fillStyle", "fill"]);
});

test("a stroke without a fill does not fill, and resets the caps", () => {
  const { context, calls, names } = recorder();
  paintPath(context, { d: "M0 0H1", stroke: { color: "#000", width: 2, cap: "round" } });
  expect(names()).not.toContain("fill");
  expect(calls).toContainEqual(["lineCap", "round"]);
  expect(calls).toContainEqual(["lineJoin", "miter"]);
});

test("a radial gradient is stretched to an ellipse inside the path", () => {
  const { context, calls, names } = recorder();
  paintPath(context, {
    d: "M0 0H20V10H0Z",
    fill: { kind: "radial", center: [10, 5], radius: [10, 5], stops: [[0, "red"]] },
  });
  expect(calls).toContainEqual(["scale", 1, 0.5]);
  expect(calls).toContainEqual(["fillRect", -10, -10, 20, 20]);
  expect(names().indexOf("clip")).toBeLessThan(names().indexOf("scale"));
  expect(names().at(-1)).toBe("restore");
});

test("a blurred shape is drawn off the canvas and casts its shadow back, scaled", () => {
  const { context, calls } = recorder();
  paintPath(context, { d: "M0 0H1V1Z", fill: "rgba(0, 0, 0, 0.3)", blur: 3 });
  expect(calls).toContainEqual(["setTransform", 2, 0, 0, 2, 104, 6]);
  expect(calls).toContainEqual(["shadowOffsetX", -100]);
  expect(calls).toContainEqual(["shadowBlur", 12]);
  expect(calls).toContainEqual(["shadowColor", "rgba(0, 0, 0, 0.3)"]);
});
