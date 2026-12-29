import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action } from "./apply";
import "./basket";
import "./branch";
import "./bread";
import { changeDue, currentLine, customerAt, isReady, linesOf, notesOf } from "./customer";
import type { Item, Look } from "./customer";
import "./deals";
import { money } from "./money";
import { present } from "./present";
import { start } from "./shift";
import type { Seat, Shift } from "./shift";
import type { ItemKind, StageId } from "./stages";

// Written out again from the system design, so a wrong number in the stage table fails here.
const CLOTHES = { jaket: [80, 120, 10], syal: [40, 60, 10] } as const;
const EXTRAS = { payung: [20, 28, 2], tas: [40, 48, 2] } as const;
const BOXED = { bakpia: [4, 9, 1], kunci: [3, 6, 1] } as const;
const PRICE: Partial<Record<ItemKind, readonly [min: number, max: number, step: number]>> = {
  ...CLOTHES,
  ...EXTRAS,
  ...BOXED,
  batik: [60, 100, 10],
};

const priced = ({ kind, price }: Item): boolean => {
  const [min, max, step] = present(PRICE[kind], "a price");
  return price >= min && price <= max && price % step === 0;
};

// The smallest multiple of 50 above the total.
const above = (total: number) =>
  present(
    [50, 100, 150, 200, 250, 300, 350, 400, 450, 500].find((amount) => amount > total),
    "an amount",
  );

test("6-1: 10,000 seeds stay inside the tables", () => {
  const bad: Array<unknown> = [];
  const seen = new Set<string>();
  for (let seed = 0; seed < 10_000; seed++) {
    const { items, payment } = customerAt("6-1", seed, seed % 16);
    const lines = linesOf(items);
    const [first, ...others] = items;
    const { kind, price, percent = 0 } = present(first, "a discounted item");
    // What is paid, worked out here and not by totalOf.
    const total = others.reduce((sum, item) => sum + item.price, price - (price * percent) / 100);
    const change = present(payment, "a payment") - total;
    items.forEach((item) => seen.add(item.kind));
    seen.add(`${percent}%`);
    const fine =
      [10, 25, 50].includes(percent) &&
      (percent !== 25 || price % 20 === 0) &&
      kind in CLOTHES &&
      others.length === (percent === 50 ? 2 : 1) &&
      others.every((item) => item.kind in EXTRAS && item.percent === undefined) &&
      new Set(items.map((item) => item.kind)).size === items.length &&
      items.every((item) => item.count === undefined && priced(item)) &&
      total >= 52 &&
      total <= 156 &&
      total % 50 !== 0 &&
      payment === above(total) &&
      [100, 150, 200].includes(present(payment, "a payment")) &&
      change >= 1 &&
      change <= 49 &&
      lines.length === 3 &&
      lines.every((line) => Number.isInteger(line.answer)) &&
      lines.at(-1)?.answer === total;
    if (!fine) {
      bad.push({ seed, items, payment });
    }
  }
  expect(bad).toEqual([]);
  const every = ["10%", "25%", "50%", ...Object.keys({ ...CLOTHES, ...EXTRAS })];
  expect([...seen].toSorted()).toEqual(every.toSorted());
});

test("6-2: 10,000 seeds stay inside the tables", () => {
  const bad: Array<unknown> = [];
  const seen = new Set<string>();
  for (let seed = 0; seed < 10_000; seed++) {
    const { items, payment } = customerAt("6-2", seed, seed % 16);
    const lines = linesOf(items);
    const [first, second] = items;
    const { kind, price, count = 0 } = present(first, "the boxes");
    const batik = present(second, "a shirt");
    const boxes = Math.floor(count / 10);
    const loose = count % 10;
    const total = count * price + batik.price;
    const change = present(payment, "a payment") - total;
    seen.add(kind).add(`${boxes} boxes`);
    const fine =
      items.length === 2 &&
      kind in BOXED &&
      batik.kind === "batik" &&
      batik.count === undefined &&
      items.every((item) => item.percent === undefined && priced(item)) &&
      boxes >= 1 &&
      boxes <= 3 &&
      loose >= 2 &&
      loose <= 5 &&
      total >= 96 &&
      total <= 415 &&
      total % 50 !== 0 &&
      payment === above(total) &&
      present(payment, "a payment") <= 450 &&
      change >= 1 &&
      change <= 49 &&
      lines.map((line) => line.answer).join() ===
        [boxes * 10 * price, loose * price, count * price, total].join() &&
      lines.map((line) => line.op).join() === "×,×,+,+";
    if (!fine) {
      bad.push({ seed, items, payment });
    }
  }
  expect(bad).toEqual([]);
  const every = ["1 boxes", "2 boxes", "3 boxes", ...Object.keys(BOXED)];
  expect([...seen].toSorted()).toEqual(every.toSorted());
});

test("Teh Syal is first in 6-1 and Pak Dalang in 6-2, and the older ones follow", () => {
  const older: ReadonlyArray<Look> = [
    "ibu",
    "kid",
    "bapak",
    "ojek",
    "koki",
    "tante",
    "kakek",
    "adik",
    "pos",
    "guru",
    "kribo",
    "satpam",
    "dino",
    "lari",
    "koper",
    "pantai",
    "kupon",
    "kembar",
    "gamer",
    "kuat",
    "piyama",
  ];
  for (const [stage, first] of [
    ["6-1", "syal"],
    ["6-2", "dalang"],
  ] as const) {
    const who = Array.from({ length: 64 }, (_, index) => customerAt(stage, 5, index).regular);
    expect(who[0]).toBe(first);
    expect(new Set(who.slice(1))).toEqual(new Set(older));
  }
});

const item = (kind: ItemKind, price: number): Item => ({
  kind,
  price: money(price),
  revealed: false,
});

test("a percentage is the part that comes off, then the new price, and then a running total", () => {
  expect(linesOf([{ ...item("jaket", 80), percent: 25 }, item("tas", 44)])).toEqual([
    { op: "%", item: 0, percent: 25, price: money(80), answer: money(20) },
    { op: "-", item: 0, parts: [80, 20], answer: money(60) },
    { op: "+", item: 1, parts: [60, 44], answer: money(104) },
  ]);
});

test("50% is one line, and its answer is the new price", () => {
  const items = [{ ...item("jaket", 90), percent: 50 as const }, item("tas", 44)];
  expect(linesOf([...items, item("payung", 22)])).toEqual([
    { op: "%", item: 0, percent: 50, price: money(90), answer: money(45) },
    { op: "+", item: 1, parts: [45, 44], answer: money(89) },
    { op: "+", item: 2, parts: [89, 22], answer: money(111) },
  ]);
});

const boxes: ReadonlyArray<Item> = [{ ...item("bakpia", 6), count: 24 }, item("batik", 70)];

test("boxes are the full ones, the loose pieces and both together", () => {
  expect(linesOf(boxes)).toEqual([
    { op: "×", item: 0, count: 20, price: money(6), answer: money(120) },
    { op: "×", item: 0, count: 4, price: money(6), answer: money(24) },
    { op: "+", parts: [120, 24], answer: money(144) },
    { op: "+", item: 1, parts: [144, 70], answer: money(214) },
  ]);
});

test("450 is five notes", () => {
  expect(notesOf(money(450))).toEqual([100, 100, 100, 100, 50].map(money));
});

function send(shift: Shift, seat: Seat, action: Action): Shift {
  const result = apply(shift, seat, action, 0);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

const solo = { players: "solo", timer: false, patient: false, guided: false } as const;

test("each sum needs only the scan of its own item, from the first scan to the change", () => {
  const percent = [{ ...item("jaket", 80), percent: 25 as const }, item("tas", 44)];
  // The largest order of 6-2: 415.
  const largest = [{ ...item("bakpia", 9), count: 35 }, item("batik", 100)];
  const orders: ReadonlyArray<[StageId, ReadonlyArray<Item>, number, ReadonlyArray<number>]> = [
    ["6-1", percent, 150, [0, 0, 1]],
    ["6-2", largest, 450, [0, 0, 0, 1]],
  ];
  for (const [stage, items, payment, scans] of orders) {
    const begun = start(stage, solo, 1, 0);
    let shift: Shift = {
      ...begun,
      customer: { ...begun.customer, items, payment: money(payment) },
    };
    for (const scan of scans) {
      if (!shift.customer.items[scan]?.revealed) {
        expect(isReady(shift.customer)).toBe(false);
        shift = send(shift, "items", { kind: "reveal", item: scan });
      }
      const amount = currentLine(shift.customer).answer;
      shift = send(shift, "money", { kind: "enterTotal", amount });
    }
    shift = send(shift, "money", { kind: "takeMoney" });
    let left: number = changeDue(shift.customer);
    const pieces = [20, 10, 5, 2, 1].flatMap((piece) => {
      const times = Math.floor(left / piece);
      left -= times * piece;
      return Array.from({ length: times }, () => money(piece));
    });
    shift = send(shift, "money", { kind: "giveChange", pieces });
    expect([shift.served, shift.wrongFirstTries]).toEqual([1, 0]);
  }
});
