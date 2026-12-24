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
    "shift,stage,seed,timer,guided,help,event,time,customer,prices,total,answer,try,right,stars,gold,served,target,wrongFirstTries",
    "1,Warung 1-1,7,1,1,,start,1,,,,,,,,,,,",
    "1,Warung 1-1,7,1,1,,answer,2,1,3 5,8,9,1,0,,,,,",
    "1,Warung 1-1,7,1,1,,ulangi,3,,,,,,,,,,,",
    "2,Warung 1-1,8,1,1,patient,start,4,,,,,,,,,,,",
    "2,Warung 1-1,8,1,1,patient,answer,5,1,3 5,8,8,1,1,,,,,",
    "",
  ]);
});

test("only digits name a file", () => {
  expect(fileName("3")).toBe("anak-3.csv");
  for (const refused of [null, "", " 3", "3a", "Budi", "-1", "1.5", "٣"]) {
    expect(fileName(refused)).toBeUndefined();
  }
});
