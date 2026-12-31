import { expect, test } from "bun:test";
import { watchGraphics } from "./graphics";

test("tells when the graphics are gone and when they are back, until disposed", () => {
  const canvas = new EventTarget();
  const told: Array<boolean> = [];
  const graphics = watchGraphics(canvas, false, () => told.push(graphics.gone()));
  expect(graphics.gone()).toBe(false);
  canvas.dispatchEvent(new Event("webglcontextlost"));
  canvas.dispatchEvent(new Event("webglcontextrestored"));
  graphics.dispose();
  canvas.dispatchEvent(new Event("webglcontextlost"));
  expect(told).toEqual([true, false]);
  expect(graphics.gone()).toBe(false);
});

test("may be gone from the start", () => {
  expect(watchGraphics(new EventTarget(), true, () => {}).gone()).toBe(true);
});
