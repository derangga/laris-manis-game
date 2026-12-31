import { expect, test } from "bun:test";
import { fileName, toCsv } from "./csv";

test("each row carries its shift, so first tries can be counted", () => {
  const start = {
    event: "start",
    stage: "1-1",
    timer: true,
    guided: true,
    help: undefined,
  } as const;
  const sum = { customer: 1, prices: [3, 5], total: 8 };
  const csv = toCsv([
    { ...start, seed: 7, time: 1 },
    { event: "answer", ...sum, answer: 9, try: 1, right: false, time: 2.04 },
    { event: "ulangi", time: 3 },
    { ...start, seed: 8, help: "patient", time: 4 },
    { event: "answer", ...sum, answer: 8, try: 1, right: true, time: 5 },
  ]);

  expect(csv.split("\n")).toEqual([
    "shift,stage,seed,timer,guided,help,event,time,customer,prices,total,paid,answer,try,right,stars,gold,served,target,wrongFirstTries",
    "1,Warung 1-1,7,1,1,,start,1,,,,,,,,,,,,",
    "1,Warung 1-1,7,1,1,,answer,2,1,3 5,8,,9,1,0,,,,,",
    "1,Warung 1-1,7,1,1,,ulangi,3,,,,,,,,,,,,",
    "2,Warung 1-1,8,1,1,patient,start,4,,,,,,,,,,,,",
    "2,Warung 1-1,8,1,1,patient,answer,5,1,3 5,8,,8,1,1,,,,,",
    "",
  ]);
});

test("only digits name a file", () => {
  expect(fileName("3")).toBe("anak-3.csv");
  for (const refused of [null, "", " 3", "3a", "Budi", "-1", "1.5", "٣"]) {
    expect(fileName(refused)).toBeUndefined();
  }
});

test("each world names its stage after its shop", () => {
  const start = {
    event: "start",
    seed: 1,
    timer: true,
    guided: false,
    help: undefined,
    time: 0,
  } as const;
  const csv = toCsv([
    { ...start, stage: "1-1" },
    { ...start, stage: "2-1" },
    { ...start, stage: "3-1" },
    { ...start, stage: "4-1" },
    { ...start, stage: "5-1" },
    { ...start, stage: "6-1" },
  ]);
  expect(
    csv
      .split("\n")
      .slice(1, 7)
      .map((row) => row.split(",")[1]),
  ).toEqual([
    "Warung 1-1",
    "Pasar 2-1",
    "Toko Roti 3-1",
    "Minimarket 4-1",
    "Hypermarket 5-1",
    "Cabang 6-1",
  ]);
});

test("a change has its own row, with what was paid", () => {
  const sum = { customer: 1, prices: [8, 4], total: 12, paid: 20 };
  const csv = toCsv([
    { event: "start", stage: "2-2", seed: 1, timer: true, guided: false, help: undefined, time: 0 },
    { event: "change", ...sum, answer: 7, try: 1, right: false, time: 1 },
  ]);
  expect(csv.split("\n")[2]).toBe("1,Pasar 2-2,1,1,0,,change,1,1,8 4,12,20,7,1,0,,,,,");
});
