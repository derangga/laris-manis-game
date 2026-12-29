import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action } from "./apply";
import "./basket";
import "./branch";
import "./bread";
import { changeDue, currentLine, customerAt, isReady, linesOf, notesOf, shells } from "./customer";
import type { Customer, Item, Look, Shells } from "./customer";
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
  gelang: [2, 10, 1],
  kain: [45, 75, 5],
  bajaj: [35, 65, 5],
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

// 10 to 50 shells in fives, and 5 shells are 1.
const inShells = ({ shells: tag, price }: Item): boolean =>
  tag !== undefined && tag >= 10 && tag <= 50 && tag % 5 === 0 && price === tag / 5;

test("6-3: 10,000 seeds stay inside the tables", () => {
  const bad: Array<unknown> = [];
  const seen = new Set<number>();
  for (let seed = 0; seed < 10_000; seed++) {
    const { items, payment } = customerAt("6-3", seed, seed % 16);
    const lines = linesOf(items);
    const [first, second, third] = items;
    const bracelets = present(first, "the bracelets");
    const { shells: tag = 0, count = 0 } = bracelets;
    const cloth = present(second, "a cloth").price;
    const shirt = present(third, "a shirt").price;
    const each = tag / 5;
    const total = count * each + cloth + shirt;
    const change = present(payment, "a payment") - total;
    seen.add(count);
    const fine =
      items.map((item) => item.kind).join() === "gelang,kain,batik" &&
      inShells(bracelets) &&
      items.slice(1).every((item) => item.shells === undefined && item.count === undefined) &&
      items.every((item) => item.percent === undefined && priced(item)) &&
      count >= 2 &&
      count <= 5 &&
      total >= 109 &&
      total <= 225 &&
      total % 50 !== 0 &&
      payment === above(total) &&
      [150, 200, 250].includes(present(payment, "a payment")) &&
      change >= 1 &&
      change <= 49 &&
      lines.every((line) => Number.isInteger(line.answer)) &&
      lines.map((line) => line.op).join() === "shells,×,+,+" &&
      lines.map((line) => line.answer).join() ===
        [each, count * each, count * each + cloth, total].join();
    if (!fine) {
      bad.push({ seed, items, payment });
    }
  }
  expect(bad).toEqual([]);
  expect([...seen].toSorted((a, b) => a - b)).toEqual([2, 3, 4, 5]);
});

test("6-4: 10,000 seeds stay inside the tables", () => {
  const bad: Array<unknown> = [];
  const seen = new Set<string>();
  let inPercent = 0;
  for (let seed = 0; seed < 10_000; seed++) {
    const { items, payment } = customerAt("6-4", seed, seed % 16);
    const lines = linesOf(items);
    const [boxes, clothes, ...toys] = items;
    const goods = present(boxes, "the boxes");
    const worn = present(clothes, "a jacket or shirt");
    const { count = 0, shells: tag } = goods;
    const percent = worn.percent ?? 0;
    const each = tag === undefined ? goods.price : tag / 5;
    const total =
      count * each +
      worn.price -
      (worn.price * percent) / 100 +
      toys.reduce((sum, item) => sum + item.price, 0);
    const change = present(payment, "a payment") - total;
    const ops = lines.map((line) => line.op).join();
    items.forEach((item) => seen.add(item.kind));
    seen.add(`${count} pieces`).add(`${percent}%`);
    inPercent += percent ? 1 : 0;
    const ordered = percent
      ? goods.kind in BOXED &&
        tag === undefined &&
        toys.length === 0 &&
        [10, 25, 50].includes(percent) &&
        (percent !== 25 || worn.price % 20 === 0) &&
        ops === (percent === 50 ? "×,%,+" : "×,%,-,+")
      : goods.kind === "gelang" &&
        inShells(goods) &&
        toys.map((item) => item.kind).join() === "bajaj" &&
        ops === "shells,×,+,+";
    const fine =
      ordered &&
      (worn.kind === "jaket" || worn.kind === "batik") &&
      [10, 20, 30].includes(count) &&
      items.slice(1).every((item) => item.shells === undefined && item.count === undefined) &&
      items.every(priced) &&
      total >= 102 &&
      total <= 485 &&
      total % 50 !== 0 &&
      payment === above(total) &&
      present(payment, "a payment") <= 500 &&
      change >= 1 &&
      change <= 49 &&
      lines.every((line) => Number.isInteger(line.answer)) &&
      lines.at(-1)?.answer === total;
    if (!fine) {
      bad.push({ seed, items, payment });
    }
  }
  expect(bad).toEqual([]);
  const kinds = ["bakpia", "kunci", "gelang", "jaket", "batik", "bajaj"];
  const others = ["10 pieces", "20 pieces", "30 pieces", "0%", "10%", "25%", "50%"];
  expect([...seen].toSorted()).toEqual([...kinds, ...others].toSorted());
  // Half of them each.
  expect(Math.abs(inPercent - 5000)).toBeLessThan(200);
});

test("the new ones are first, and the older ones follow", () => {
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
  const news: ReadonlyArray<readonly [StageId, ReadonlyArray<Look>]> = [
    ["6-1", ["syal"]],
    ["6-2", ["dalang"]],
    ["6-3", ["selancar"]],
    ["6-4", ["konten", "cilik", "syal", "dalang", "selancar"]],
  ];
  for (const [stage, first] of news) {
    const who = Array.from({ length: 64 }, (_, index) => customerAt(stage, 5, index).regular);
    expect(who.slice(0, first.length)).toEqual([...first]);
    expect(new Set(who.slice(first.length))).toEqual(new Set(older));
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

const bracelets = (count: number): Item => ({ ...item("gelang", 8), shells: shells(40), count });

test("a price in shells is turned into money first, and then multiplied", () => {
  expect(linesOf([bracelets(4), item("kain", 55), item("batik", 70)])).toEqual([
    { op: "shells", item: 0, shells: shells(40), answer: money(8) },
    { op: "×", item: 0, count: 4, price: money(8), answer: money(32) },
    { op: "+", item: 1, parts: [32, 55], answer: money(87) },
    { op: "+", item: 2, parts: [87, 70], answer: money(157) },
  ]);
});

test("beside a percentage, pieces are still multiplied by their tens and ones", () => {
  const shirt = { ...item("batik", 80), percent: 50 as const };
  expect(linesOf([{ ...item("bakpia", 6), count: 24 }, shirt])).toEqual([
    { op: "×", item: 0, count: 20, price: money(6), answer: money(120) },
    { op: "×", item: 0, count: 4, price: money(6), answer: money(24) },
    { op: "+", item: 0, parts: [120, 24], answer: money(144) },
    { op: "%", item: 1, percent: 50, price: money(80), answer: money(40) },
    { op: "+", item: 1, parts: [144, 40], answer: money(184) },
  ]);
});

test("450 and 500 are five notes", () => {
  expect(notesOf(money(450))).toEqual([100, 100, 100, 100, 50].map(money));
  expect(notesOf(money(500))).toEqual([100, 100, 100, 100, 100].map(money));
});

test("shells are no money, and money is no shells", () => {
  const tag = shells(40);
  // @ts-expect-error shells are not a payment
  const payment: Customer["payment"] = tag;
  // @ts-expect-error nor a piece of change
  const change: Action = { kind: "giveChange", pieces: [tag] };
  // @ts-expect-error and money is not a price in shells
  const back: Shells = money(40);
  // The values are plain numbers when run: only the types keep them apart.
  expect([payment, back].map(Number)).toEqual([40, 40]);
  expect(change.kind).toBe("giveChange");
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
  const shellsOrder = [bracelets(5), item("kain", 75), item("batik", 100)];
  // The largest of each kind in 6-4: 378, which the rules never pay with 500, and 485.
  const opening = [
    { ...item("bakpia", 9), count: 30 },
    { ...item("jaket", 120), percent: 10 as const },
  ];
  const shellOpening = [
    { ...item("gelang", 10), shells: shells(50), count: 30 },
    item("jaket", 120),
    item("bajaj", 65),
  ];
  const orders: ReadonlyArray<[StageId, ReadonlyArray<Item>, number, ReadonlyArray<number>]> = [
    ["6-1", percent, 150, [0, 0, 1]],
    ["6-2", largest, 450, [0, 0, 0, 1]],
    ["6-3", shellsOrder, 250, [0, 0, 1, 2]],
    ["6-4", opening, 500, [0, 1, 1, 1]],
    ["6-4", shellOpening, 500, [0, 0, 1, 2]],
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

// Taken from the code before the profit report came in: a seed must keep giving the same shift.
test("the orders of World 6 are what they were", () => {
  const hash = new Bun.CryptoHasher("sha256");
  for (const level of [1, 2, 3, 4] as const) {
    for (let seed = 0; seed < 100; seed++) {
      for (let index = 0; index < 10; index++) {
        hash.update(JSON.stringify(customerAt(`6-${level}`, seed, index)));
      }
    }
  }
  expect(hash.digest("hex")).toBe(
    "d03cefab9590928036001a7eb96483484047c4b36012ab8ef5eab5bb6cee4bf7",
  );
});
