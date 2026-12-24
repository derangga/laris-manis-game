import { expect, test } from "bun:test";
import { createToGame } from "./to-game";

// A scale of 2/3 CSS pixels per design unit.
const view = { width: 1266, height: 585 };

test("upright, the window's corners are the view's corners", () => {
  const toGame = createToGame({ width: 844, height: 390 }, false, view);
  expect(toGame(0, 0)).toEqual({ x: 0, y: 0 });
  expect(toGame(844, 0)).toEqual({ x: 1266, y: 0 });
  expect(toGame(844, 390)).toEqual({ x: 1266, y: 585 });
  expect(toGame(0, 390)).toEqual({ x: 0, y: 585 });
  expect(toGame(211, 260)).toEqual({ x: 316.5, y: 390 });
});

test("sideways, the view's top left is at the window's top right", () => {
  // The window is 390 x 844, and the turned root is 844 x 390.
  const toGame = createToGame({ width: 844, height: 390 }, true, view);
  expect(toGame(390, 0)).toEqual({ x: 0, y: 0 });
  expect(toGame(390, 844)).toEqual({ x: 1266, y: 0 });
  expect(toGame(0, 844)).toEqual({ x: 1266, y: 585 });
  expect(toGame(0, 0)).toEqual({ x: 0, y: 585 });
  expect(toGame(130, 211)).toEqual({ x: 316.5, y: 390 });
});
