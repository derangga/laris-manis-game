import { expect, test } from "bun:test";
import { nextMessage } from "./due";
import type { Message } from "./due";

const all = { damaged: true, cannotSave: true, restDue: true, told: new Set<Message>() };
const told = (...messages: Array<Message>) => ({ ...all, told: new Set(messages) });

test("on the map they come one by one: damaged, cannot save, rest", () => {
  expect(nextMessage({ screen: "map", ...all })).toBe("damaged");
  expect(nextMessage({ screen: "map", ...told("damaged") })).toBe("cannotSave");
  expect(nextMessage({ screen: "map", ...told("damaged", "cannotSave") })).toBe("rest");
  const none = { ...told("damaged", "cannotSave"), restDue: false };
  expect(nextMessage({ screen: "map", ...none })).toBeUndefined();
});

test("the title shows only the damaged save", () => {
  expect(nextMessage({ screen: "title", ...all })).toBe("damaged");
  expect(nextMessage({ screen: "title", ...told("damaged") })).toBeUndefined();
});

test("no other screen shows a message", () => {
  for (const screen of ["opening", "choosing", "badge", "1-1"]) {
    expect(nextMessage({ screen, ...all })).toBeUndefined();
  }
});
