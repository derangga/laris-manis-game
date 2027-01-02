import { expect, test } from "bun:test";
import { endingOf } from "./ending";

const counted = (passed: boolean) => {
  const calls: Array<string> = [];
  const ending = endingOf({
    save: () => calls.push("save"),
    hasReport: () => passed,
    report: () => calls.push("report"),
    results: () => calls.push("results"),
  });
  return { calls, ending };
};

test("a passed shift is saved once, before its report, however often it ends", () => {
  const { calls, ending } = counted(true);
  // A hidden page before the report, and again while it shows.
  ending.end();
  ending.end();
  expect(calls).toEqual(["save", "report"]);
});

test("a failed shift has no report", () => {
  const { calls, ending } = counted(false);
  ending.end();
  ending.end();
  expect(calls).toEqual(["save", "results"]);
});

test("a shift saved on the way out is not saved again when it ends", () => {
  const { calls, ending } = counted(true);
  ending.save();
  ending.save();
  ending.end();
  // A pause during the report, then "Peta".
  ending.save();
  expect(calls).toEqual(["save", "report"]);
});
