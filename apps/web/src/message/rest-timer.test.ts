import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { createRestTimer, REST_MS } from "./rest-timer";

let time = 0;
let due = 0;
const pass = (ms: number) => {
  time += ms;
  jest.advanceTimersByTime(ms);
};
const timer = () =>
  createRestTimer(
    () => due++,
    () => time,
  );

beforeEach(() => {
  due = 0;
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

test("due once, after 30 minutes of running", () => {
  timer().run(true);
  pass(REST_MS - 1);
  expect(due).toBe(0);
  pass(1);
  pass(REST_MS);
  expect(due).toBe(1);
});

test("time while stopped does not count", () => {
  const rest = timer();
  rest.run(true);
  pass(REST_MS - 1000);
  rest.run(false);
  pass(REST_MS);
  expect(due).toBe(0);
  rest.run(true);
  rest.run(true);
  pass(999);
  expect(due).toBe(0);
  pass(1);
  expect(due).toBe(1);
});

test("restart counts from 0 again", () => {
  const rest = timer();
  rest.run(true);
  pass(REST_MS);
  rest.restart();
  pass(REST_MS - 1);
  expect(due).toBe(1);
  pass(1);
  expect(due).toBe(2);
});

test("a restart while stopped waits for the next run", () => {
  const rest = timer();
  rest.restart();
  pass(REST_MS);
  expect(due).toBe(0);
  rest.run(true);
  pass(REST_MS);
  expect(due).toBe(1);
});
