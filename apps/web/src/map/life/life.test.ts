import { expect, test } from "bun:test";
import { createMovers } from "./life";
import type { Life, Mover } from "./life";

const hen: Mover = {
  kind: "hen",
  start: "stand",
  states: {
    stand: {
      rest: [1000, 3000],
      next: [
        ["peck", 3],
        ["walk", 1],
      ],
      tap: "hop",
    },
    there: { cell: 5, rest: [2000, 2000], next: [["back", 1]] },
  },
  clips: {
    peck: {
      to: "stand",
      frames: [
        [1, 100],
        [-1, 50],
      ],
    },
    walk: { to: "there", frames: [[2, 100]] },
    back: { to: "stand", frames: [[3, 100]] },
    hop: { to: "stand", frames: [[4, 200]] },
  },
};
const flag: Mover = {
  kind: "wind",
  start: "still",
  states: { still: { rest: [1000, 1000], next: [["sway", 1]] } },
  clips: { sway: { to: "still", frames: [[9, 500]] } },
};

// Half of every range, and the first of every choice.
const half = () => 0.5;

const cellOf = (movers: ReturnType<typeof createMovers>) => movers.look(0).cell;

test("a mover rests, plays a clip by its times, and rests again", () => {
  const movers = createMovers([hen], 0, half);
  // A part of its own rest at first: half of 2000.
  expect(movers.next(999)).toEqual({ changed: [], started: [], wake: 1000 });
  expect(movers.next(1000)).toEqual({ changed: [0], started: [], wake: 1100 });
  expect(cellOf(movers)).toBe(1);
  expect(movers.next(1100)).toEqual({ changed: [0], started: [], wake: 1150 });
  expect(cellOf(movers)).toBe(-1);
  // The end of the clip changes nothing that shows.
  expect(movers.next(1150)).toEqual({ changed: [], started: [], wake: 3150 });
});

test("the next clip is taken by weight, and the state is the one it ends in", () => {
  // Of 4: below 3 is the peck, from 3 on the walk.
  const movers = createMovers([hen], 0, () => 0.8);
  const { wake } = movers.next(0);
  movers.next(wake);
  expect(cellOf(movers)).toBe(2);
  movers.next(wake + 100);
  expect(cellOf(movers)).toBe(5);
  expect(movers.next(wake + 100).wake).toBe(wake + 2100);
});

test("only about a third of the people and the wind move at once, and the others wait", () => {
  const playing = (count: number) => {
    const movers = createMovers(
      Array.from({ length: count }, () => flag),
      0,
      half,
    );
    return movers.next(500).changed.length;
  };
  expect(playing(2)).toBe(2);
  expect(playing(6)).toBe(2);
  expect(playing(12)).toBe(4);
  // The animals are free.
  const movers = createMovers([flag, flag, flag, hen, hen, hen], 0, half);
  expect(movers.next(500).changed).toEqual([0, 1]);
  // Those two end, and the hens start.
  expect(movers.next(1000).changed).toEqual([0, 1, 3, 4, 5]);
  // The one that waited asks again.
  expect(movers.next(1100).changed).toContain(2);
});

test("a late screen does not make the pictures last longer", () => {
  const movers = createMovers([hen], 0, half);
  // Due at 1000, drawn at 1016: the next picture still comes at 1100.
  expect(movers.next(1016).wake).toBe(1100);
  // So late that one picture is left out: at rest since 1150.
  expect(movers.next(1160)).toEqual({ changed: [0], started: [], wake: 3150 });
  // Asleep for an hour: it goes on, and does not catch up.
  expect(movers.next(3_600_000).wake).toBe(3_600_100);
});

test("a clip that blends fades each picture into the next, and the last into the end", () => {
  const sway: Mover = {
    ...flag,
    clips: {
      sway: {
        to: "still",
        blend: true,
        frames: [
          [-1, 100],
          [9, 100],
        ],
      },
    },
  };
  const movers = createMovers([sway], 0, half);
  movers.next(500);
  expect(movers.look(0)).toMatchObject({ cell: -1, into: 9, mix: 0 });
  // It changes all the time, so it wants the next picture of the screen.
  expect(movers.next(525)).toEqual({ changed: [0], started: [], wake: 525 });
  expect(movers.look(0)).toMatchObject({ cell: -1, into: 9, mix: 0.25 });
  movers.next(650);
  expect(movers.look(0)).toMatchObject({ cell: 9, into: -1, mix: 0.5 });
  movers.next(700);
  expect(movers.look(0)).toMatchObject({ cell: -1, mix: 0 });
});

test("a mover that walks is drawn where it is, and stays where it arrives", () => {
  const walker: Mover = {
    kind: "hen",
    start: "here",
    states: {
      here: { rest: [0, 0], next: [["go", 1]] },
      there: { cell: 5, rest: [100, 100], next: [["look", 1]], at: [40, -8] },
    },
    clips: {
      go: {
        to: "there",
        frames: [
          [2, 100],
          [3, 100, 20, -4],
        ],
      },
      look: { to: "there", frames: [[6, 100, 4, 0]] },
    },
  };
  const movers = createMovers([walker], 0, half);
  const at = (time: number) => {
    movers.next(time);
    const { cell, x, y } = movers.look(0);
    return [cell, x, y];
  };
  expect(at(0)).toEqual([2, 0, 0]);
  expect(at(100)).toEqual([3, 20, -4]);
  expect(at(200)).toEqual([5, 40, -8]);
  expect(at(300)).toEqual([6, 44, -8]);
});

test("a tap at rest plays the tap clip at once, and no other tap counts until it ends", () => {
  const movers = createMovers([hen], 0, half);
  movers.tap(0, 100);
  expect(movers.next(100)).toEqual({ changed: [0], started: [0], wake: 300 });
  expect(cellOf(movers)).toBe(4);
  movers.tap(0, 150);
  movers.next(300);
  expect(cellOf(movers)).toBe(-1);
  // Resting, not hopping a second time.
  expect(movers.next(300).wake).toBe(2300);
});

test("a tap in a clip plays right after it, and is told once, when it starts", () => {
  const movers = createMovers([hen], 0, half);
  expect(movers.next(1000).started).toEqual([]);
  movers.tap(0, 1010);
  expect(movers.next(1100).started).toEqual([]);
  expect(movers.next(1150).started).toEqual([0]);
  expect(cellOf(movers)).toBe(4);
  movers.tap(0, 1200);
  expect(movers.next(1350).started).toEqual([]);
});

test("a tap on a state without a tap clip does nothing", () => {
  const movers = createMovers([flag], 0, half);
  movers.tap(0, 100);
  expect(movers.next(100)).toEqual({ changed: [], started: [], wake: 500 });
});

test("after a pause everything goes on where it was", () => {
  const movers = createMovers([hen], 0, half);
  movers.next(1000);
  movers.shift(60_000);
  expect(movers.next(61_050)).toEqual({ changed: [], started: [], wake: 61_100 });
  expect(cellOf(movers)).toBe(1);
});

// The data of the maps, as the scripts of the look wrote it.
const maps = await Array.fromAsync(new Bun.Glob("*.json").scan(import.meta.dir));

test.each(maps)("%s is a map's life", async (name) => {
  const { width, cells, movers }: Life = await Bun.file(`${import.meta.dir}/${name}`).json();
  for (const cell of cells) {
    const [sx = -1, sy = -1, w = 0, h = 0, x = -1, y = -1] = cell;
    expect(cell.filter((value) => value % 4 === 0 && value >= 0)).toHaveLength(6);
    expect(w * h).toBeGreaterThan(0);
    expect(Math.min(sx, sy)).toBeGreaterThanOrEqual(0);
    expect(sx + w).toBeLessThanOrEqual(width);
    expect(x + w).toBeLessThanOrEqual(3376);
    expect(y + h).toBeLessThanOrEqual(2960);
  }
  const isCell = (cell: number) => cell >= 0 && cell < cells.length;
  for (const mover of movers) {
    expect(["hen", "chick", "oyen", "person", "wind"]).toContain(mover.kind);
    const { states, clips } = mover;
    expect(states[mover.start]).toBeDefined();
    expect(states[mover.start]?.cell).toBeUndefined();
    expect(mover.under === undefined || isCell(mover.under)).toBe(true);
    for (const state of Object.values(states)) {
      expect(state?.cell === undefined || isCell(state.cell)).toBe(true);
      const [from = -1, to = -1] = state?.rest ?? [];
      expect(from >= 0 && to >= from).toBe(true);
      // Every state can be left.
      expect(state?.next.some(([, weight]) => Number(weight) > 0)).toBe(true);
      for (const [clip] of state?.next ?? []) {
        expect(clips[String(clip)]).toBeDefined();
      }
      if (mover.kind === "hen" || mover.kind === "chick" || mover.kind === "oyen") {
        expect(clips[state?.tap ?? ""]).toBeDefined();
      }
    }
    for (const clip of Object.values(clips)) {
      expect(states[clip?.to ?? ""]).toBeDefined();
      expect(clip?.frames.length).toBeGreaterThan(0);
      for (const [cell = -2, ms = 0] of clip?.frames ?? []) {
        expect(cell === -1 || isCell(cell)).toBe(true);
        expect(ms).toBeGreaterThan(0);
      }
    }
  }
});

test.each(maps)("in %s a bird is in the air only after a tap", async (name) => {
  const { movers }: Life = await Bun.file(`${import.meta.dir}/${name}`).json();
  for (const { kind, start, states, clips } of movers) {
    if (kind !== "hen" && kind !== "chick") {
      continue;
    }
    const taps = new Set(Object.values(states).map((state) => state?.tap));
    // The last picture is the bird back on the ground.
    const hop = clips[states[start]?.tap ?? ""]?.frames.slice(0, -1).map(([cell]) => cell) ?? [];
    expect(hop.length).toBeGreaterThan(0);
    const calm = [
      ...Object.values(states).map((state) => state?.cell),
      ...Object.entries(clips)
        .filter(([clip]) => !taps.has(clip))
        .flatMap(([, clip]) => clip?.frames.map(([cell]) => cell) ?? []),
    ];
    expect(calm.filter((cell) => cell !== undefined && hop.includes(cell))).toEqual([]);
  }
});

test.each(maps)("in %s everything that moves shows 24 pictures a second or fades", async (name) => {
  const { movers }: Life = await Bun.file(`${import.meta.dir}/${name}`).json();
  const slow = movers.flatMap(({ kind, clips }) =>
    Object.entries(clips)
      // A blink is one picture.
      .filter(([clip, data]) => !clip.startsWith("blink") && !data?.blend)
      .filter(([, data]) => data?.frames.some(([, ms = 0]) => ms > 1000 / 24))
      .map(([clip]) => `${kind} ${clip}`),
  );
  expect(slow).toEqual([]);
});

test.each(maps)("%s and its sheet are 500 KB at most on a phone", async (name) => {
  const data = await Bun.file(`${import.meta.dir}/${name}`).json();
  const sheet = Bun.file(`${import.meta.dir}/${name.replace(".json", "-life.webp")}`);
  expect(sheet.size + Bun.gzipSync(JSON.stringify(data)).length).toBeLessThanOrEqual(500_000);
});
