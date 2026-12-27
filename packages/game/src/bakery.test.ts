import { expect, test } from "bun:test";
import { apply } from "./apply";
import { nextTray, packed } from "./bread";
import { currentLine, customerAt, isCounted, linesOf, totalOf } from "./customer";
import { money } from "./money";
import { present } from "./present";
import { expire, pause, start, stopTimer } from "./shift";
import type { Seat, Shift } from "./shift";
import { STAGES } from "./stages";
import type { ItemKind, Stage, StageId } from "./stages";

// Written out again from the system design, so a wrong number in the stage table fails here.
const PRICE: Partial<Record<ItemKind, number>> = {
  sus: 2,
  donat: 3,
  cokelat: 4,
  tawar: 5,
  bolu: 10,
};
const ORDERS = [
  { stage: "3-1", kinds: ["sus", "tawar", "bolu"], pieces: [[2, 10]] },
  { stage: "3-2", kinds: ["donat", "cokelat"], pieces: [[2, 10]] },
  { stage: "3-3", kinds: ["sus", "donat", "cokelat"], pieces: [[10, 24]] },
  {
    stage: "3-4",
    kinds: ["sus", "donat", "cokelat", "tawar"],
    pieces: [
      [10, 10],
      [2, 6],
    ],
  },
] as const;

for (const { stage, kinds, pieces } of ORDERS) {
  test(`${stage}: 10,000 seeds stay inside the tables`, () => {
    const bad: Array<unknown> = [];
    const seen = new Set<string>();
    for (let seed = 0; seed < 10_000; seed++) {
      const { items, payment } = customerAt(stage, seed, seed % 8);
      const total = totalOf(items);
      const lines = linesOf(items);
      const note = [10, 20, 50].find((value) => value > total);
      const products = lines.filter((line) => line.op === "×");
      const fine =
        total <= 49 &&
        payment === note &&
        payment - total >= 1 &&
        payment - total <= 30 &&
        lines.length <= 3 &&
        lines.at(-1)?.answer === total &&
        products.every((line) => line.answer === line.count * line.price) &&
        products.reduce((sum, line) => sum + line.answer, 0) === total &&
        items.length === pieces.length &&
        new Set(items.map((item) => item.kind)).size === items.length &&
        items.every(({ kind, price, count = 0 }, at) => {
          const [min, max] = pieces[at] ?? [0, 0];
          seen.add(`${kind} ${count}`);
          return (
            (kinds as ReadonlyArray<ItemKind>).includes(kind) &&
            price === PRICE[kind] &&
            count >= min &&
            count <= max
          );
        });
      if (!fine) {
        bad.push({ seed, items, payment });
      }
    }
    expect(bad).toEqual([]);
    // Every kind comes, with the fewest and the most pieces that fit.
    const [min, max] = pieces[0];
    for (const kind of kinds.filter((one) => (PRICE[one] ?? 0) * min <= 49)) {
      expect(seen).toContain(`${kind} ${min}`);
      expect(seen).toContain(`${kind} ${Math.min(max, Math.floor(49 / (PRICE[kind] ?? 1)))}`);
    }
  });
}

test("13 donuts are three sums", () => {
  const items = [{ kind: "donat" as const, price: money(3), count: 13, revealed: true }];
  expect(linesOf(items)).toEqual([
    { op: "×", item: 0, count: 10, price: money(3), answer: money(30) },
    { op: "×", item: 0, count: 3, price: money(3), answer: money(9) },
    { op: "+", parts: [30, 9], answer: money(39) },
  ]);
});

test("the new customer comes first and only once, then the market's take turns", () => {
  const who = (stage: (typeof ORDERS)[number]["stage"]) =>
    Array.from({ length: 11 }, (_, index) => customerAt(stage, 5, index).regular);
  const round = ["ojek", "ibu", "koki", "kid", "tante", "bapak", "kakek", "adik"] as const;
  expect(who("3-1")).toEqual(["pos", ...round, "ojek", "ibu"]);
  expect(who("3-2")[0]).toBe("guru");
  expect(who("3-3")[0]).toBe("kribo");
  expect(who("3-4")).toEqual(["mempelai", "pengantin", ...round, "ojek"]);
  expect(Object.values<Stage>(STAGES).filter((stage) => stage.first)).toHaveLength(12);
});

function send(shift: Shift, seat: Seat, action: Parameters<typeof apply>[2]): Shift {
  const result = apply(shift, seat, action, 0);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

const solo = { players: "solo", timer: true, patient: false, guided: false } as const;

// Puts in the trays the rules point at until the sums start.
function pack(from: Shift): Shift {
  let shift = from;
  while (shift.customer.phase === "packing") {
    const tray = present(nextTray(shift.customer), "a tray");
    shift = send(shift, "items", { kind: "fillBox", tray });
  }
  return shift;
}

// A wedding order of three sums, with the given wrong tries before each right answer.
function solve(misses: ReadonlyArray<number>): Shift {
  let shift = pack(start("3-4", solo, 1, 0));
  for (const item of shift.customer.items.keys()) {
    shift = send(shift, "items", { kind: "reveal", item });
  }
  for (const [line, tries] of misses.entries()) {
    expect(shift.customer).toMatchObject({ phase: "asking", line, misses: 0 });
    const { answer } = currentLine(shift.customer);
    for (let n = 0; n < tries; n++) {
      shift = send(shift, "money", { kind: "enterTotal", amount: money(answer + 1) });
    }
    shift = send(shift, "money", { kind: "enterTotal", amount: answer });
  }
  expect(shift.customer.phase).toBe("paying");
  expect(shift.wait.kind).toBe("stopped");
  return shift;
}

test("wrong tries in one order count once, and a shown answer keeps the customer uncounted", () => {
  expect(solve([1, 1, 1]).wrongFirstTries).toBe(1);
  expect(solve([0, 0, 1]).wrongFirstTries).toBe(1);
  expect(isCounted(solve([2, 2, 2]).customer)).toBe(true);
  for (const misses of [
    [3, 0, 0],
    [0, 3, 0],
    [0, 0, 3],
  ]) {
    expect(isCounted(solve(misses).customer)).toBe(false);
  }
});

const sizeOf = (trays: ReadonlyArray<{ readonly count: number }>) =>
  trays.reduce((sum, tray) => sum + tray.count, 0);

test("only 3-3 and 3-4 pack, and packing leaves the order as it was", () => {
  for (const { stage } of ORDERS) {
    const { phase, packing } = customerAt(stage, 1, 0);
    const boxed = stage === "3-3" || stage === "3-4";
    expect([phase, packing !== undefined]).toEqual([boxed ? "packing" : "asking", boxed]);
  }
});

const rejected = (shift: Shift, action: Parameters<typeof apply>[2], seat: Seat = "items") => {
  const result = apply(shift, seat, action, 0);
  return result.ok ? null : result.error;
};

const traysOf = (shift: Shift) => present(shift.customer.packing, "trays").trays;

// Every way to fill the boxes, one tray at a time. False when one of them leaves no way on.
function neverStuck(shift: Shift, seen = new Set<string>()): boolean {
  const { full, open } = packed(shift.customer);
  const { placed } = present(shift.customer.packing, "trays");
  // The open box can always be emptied, so only the closed boxes matter.
  const key = placed
    .slice(0, placed.length - open.length)
    .toSorted((one, other) => one - other)
    .join();
  if (seen.has(key)) {
    return true;
  }
  seen.add(key);
  let empty = shift;
  for (const _ of open) {
    empty = send(empty, "items", { kind: "takeBack" });
  }
  const closes: Array<Shift> = [];
  // Fills the open box in every order, and keeps each way that closes it.
  const fill = (from: Shift): void => {
    for (const tray of traysOf(from).keys()) {
      const result = apply(from, "items", { kind: "fillBox", tray }, 0);
      const next = result.ok ? result.value.shift : from;
      if (!result.ok || next.customer.packing?.misses !== from.customer.packing?.misses) {
        continue;
      }
      if (next.customer.phase === "asking" || packed(next.customer).full > full) {
        closes.push(next);
      } else {
        fill(next);
      }
    }
  };
  fill(empty);
  return (
    closes.length > 0 &&
    closes.every((next) => next.customer.phase === "asking" || neverStuck(next, seen))
  );
}

for (const stage of ["3-3", "3-4"] as const) {
  test(`${stage}: the trays of 2,000 seeds are the order, and never get stuck`, () => {
    const bad: Array<number> = [];
    const inOneBox = new Set<number>();
    for (let seed = 0; seed < 2000; seed++) {
      const shift = start(stage, solo, seed, 0);
      const { items } = shift.customer;
      const { trays, boxes } = present(shift.customer.packing, "trays");
      const [first, second] = items;
      const own = trays.filter((tray) => tray.kind === first?.kind);
      const others = trays.filter((tray) => tray.kind !== first?.kind);
      const fine =
        trays.length <= 5 &&
        trays.every((tray) => tray.count >= 1 && tray.count <= 9) &&
        boxes === Math.floor((first?.count ?? 0) / 10) &&
        sizeOf(own) === first?.count &&
        others.length === items.length - 1 &&
        others.every((tray) => tray.kind === second?.kind && tray.count === second.count) &&
        neverStuck(shift);
      if (!fine) {
        bad.push(seed);
      }
      if (boxes === 1) {
        inOneBox.add(pack(shift).customer.packing?.placed.length ?? 0);
      }
    }
    expect(bad).toEqual([]);
    expect(inOneBox).toContain(2);
    expect(inOneBox).toContain(3);
  });
}

// The first shift of a stage whose first customer passes `wanted`.
function find(stage: StageId, wanted: (shift: Shift) => boolean): Shift {
  for (let seed = 0; seed < 2000; seed++) {
    const shift = start(stage, solo, seed, 0);
    if (wanted(shift)) {
      return shift;
    }
  }
  throw new Error("no such order");
}

const fill = (shift: Shift, tray: number): Shift => send(shift, "items", { kind: "fillBox", tray });

test("ten packing misses change no stars, and the customer still counts", () => {
  let shift = start("3-4", solo, 1, 0);
  const other = traysOf(shift).findIndex((tray) => tray.kind !== shift.customer.items[0]?.kind);
  for (let n = 0; n < 10; n++) {
    shift = fill(shift, other);
  }
  expect(shift.customer.packing).toMatchObject({ misses: 10, placed: [] });
  expect(shift.wrongFirstTries).toBe(0);
  expect(isCounted(shift.customer)).toBe(true);
});

test("takeBack empties the open box only, and a tray that is not there is no miss", () => {
  const begin = start("3-3", solo, 1, 0);
  expect(rejected(begin, { kind: "takeBack" })).toBe("noSuchItem");
  expect(rejected(begin, { kind: "fillBox", tray: 5 })).toBe("noSuchItem");
  const tray = present(nextTray(begin.customer), "a tray");
  const one = fill(begin, tray);
  expect(packed(one.customer)).toMatchObject({ full: 0, open: [tray] });
  expect(packed(one.customer).boxOf(tray)).toBe(0);
  expect(rejected(one, { kind: "fillBox", tray })).toBe("noSuchItem");
  expect(send(one, "items", { kind: "takeBack" }).customer).toEqual(begin.customer);

  let two = find("3-3", (shift) => shift.customer.packing?.boxes === 2);
  while (packed(two.customer).full === 0) {
    two = fill(two, present(nextTray(two.customer), "a tray"));
  }
  expect(two.customer.phase).toBe("packing");
  expect(rejected(two, { kind: "takeBack" })).toBe("noSuchItem");
});

test("a tray too many is a miss, and in a dead end no tray is named", () => {
  // A tray that leaves no way to ten, and another one too large for what is left.
  const deadEnd = (shift: Shift) => {
    for (const [first, { count }] of traysOf(shift).entries()) {
      const one = fill(shift, first);
      const big = traysOf(one).findIndex((tray, at) => at !== first && tray.count > 10 - count);
      if (one.customer.packing?.misses === 0 && nextTray(one.customer) === undefined && big >= 0) {
        return { one, big };
      }
    }
    return undefined;
  };
  const shift = find("3-3", (order) => order.customer.packing?.boxes === 1 && !!deadEnd(order));
  const { one, big } = present(deadEnd(shift), "a dead end");
  expect(one.customer.phase).toBe("packing");
  expect(fill(one, big).customer).toEqual({
    ...one.customer,
    packing: { ...present(one.customer.packing, "trays"), misses: 1 },
  });
});

test("packing has its own moment, and time runs in it as in the sums", () => {
  const begin = start("3-3", solo, 1, 0);
  expect(rejected(begin, { kind: "reveal", item: 0 })).toBe("wrongMoment");
  expect(rejected(begin, { kind: "enterTotal", amount: money(1) }, "money")).toBe("wrongMoment");
  const sums = pack(begin);
  expect(rejected(sums, { kind: "takeBack" })).toBe("wrongMoment");
  expect(rejected(sums, { kind: "fillBox", tray: 0 })).toBe("wrongMoment");
  expect(rejected(start("3-1", solo, 1, 0), { kind: "takeBack" })).toBe("wrongMoment");

  expect(expire(begin, 76_000).shift.customer.phase).toBe("gaveUp");
  expect(rejected(pause(begin, 0), { kind: "takeBack" })).toBe("wrongMoment");
  expect(stopTimer(begin, 0).customer.phase).toBe("packing");
  const guided = start("3-3", { ...solo, guided: true }, 1, 0);
  expect(guided.wait.kind).toBe("stopped");
  expect(pack(guided).customer.phase).toBe("asking");
});
