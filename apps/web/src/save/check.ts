import { isSavedStageId } from "@laris/game/progress";
import type { Best, Progress, SavedStageId } from "@laris/game/progress";

export type Player = "bimo" | "tala";

export type Settings = {
  readonly timer: boolean;
  readonly sound: boolean;
  readonly music: boolean;
};

// The shape of database design section 5, without `version`.
export type SaveData = {
  readonly player: Player | null;
  readonly progress: Progress;
  readonly failsInARow: Readonly<Partial<Record<SavedStageId, number>>>;
  readonly settings: Settings;
  readonly profileId: string | null;
  // A child chose here after the join, and the account does not have that choice yet.
  readonly playerToSend?: true;
  // How often the child's part was cleared here, which makes an older answer of the account too old.
  readonly clears?: number;
  // PUTs of this phone that may have been written. A join is taken back only when there is none.
  readonly puts?: number;
  // The scenes of the story seen to the end or skipped. Absent: none. A newer version's are kept.
  readonly seen?: ReadonlyArray<string>;
};

export const VERSION = 1;

// Each step turns the version it is listed under into the next one.
export type Upgrades = Readonly<Record<number, (old: object) => object>>;

export const fresh = (): SaveData => ({
  player: null,
  progress: {},
  failsInARow: {},
  settings: { timer: true, sound: true, music: true },
  profileId: null,
});

/** Throws on a save that cannot be read. */
export function parse(text: string, upgrades: Upgrades): SaveData {
  let raw = object(JSON.parse(text));
  let version = "version" in raw ? raw.version : undefined;
  if (typeof version !== "number") {
    return fail("version");
  }
  while (version < VERSION) {
    const step = upgrades[version];
    if (!step) {
      return fail("version");
    }
    raw = step(raw);
    version += 1;
  }
  // A newer version than this code knows.
  if (version !== VERSION) {
    return fail("version");
  }
  return check(raw);
}

// Strict on types and impossible values. Unknown keys are dropped, but a stage of a newer version is
// kept.
function check(raw: object): SaveData {
  const {
    player,
    progress,
    failsInARow,
    settings,
    profileId,
    playerToSend = false,
    clears = 0,
    puts = 0,
    seen = [],
  } = raw as Record<string, unknown>;
  const { timer, sound, music } = object(settings) as Record<string, unknown>;
  if (player !== null && player !== "bimo" && player !== "tala") {
    return fail("player");
  }
  if (profileId !== null && typeof profileId !== "string") {
    return fail("profileId");
  }
  if (typeof playerToSend !== "boolean") {
    return fail("playerToSend");
  }
  if (typeof timer !== "boolean" || typeof sound !== "boolean" || typeof music !== "boolean") {
    return fail("settings");
  }
  const scenes = names(seen);
  const cleared = count(clears, "clears");
  const sends = count(puts, "puts");
  return {
    player,
    progress: stages(progress, best),
    failsInARow: stages(failsInARow, count),
    settings: { timer, sound, music },
    profileId,
    ...(playerToSend && { playerToSend }),
    ...(cleared > 0 && { clears: cleared }),
    ...(sends > 0 && { puts: sends }),
    ...(scenes.length > 0 && { seen: scenes }),
  };
}

function names(value: unknown): ReadonlyArray<string> {
  return Array.isArray(value) && value.every((name) => typeof name === "string")
    ? value
    : fail("seen");
}

function stages<T>(value: unknown, entry: (value: unknown) => T): Partial<Record<SavedStageId, T>> {
  const from = object(value) as Record<string, unknown>;
  const to: Partial<Record<SavedStageId, T>> = {};
  for (const id of Object.keys(from).filter(isSavedStageId)) {
    to[id] = entry(from[id]);
  }
  return to;
}

function best(value: unknown): Best {
  const { stars, gold } = object(value) as Record<string, unknown>;
  if (stars !== 1 && stars !== 2 && stars !== 3) {
    return fail("stars");
  }
  if (typeof gold !== "boolean" || (gold && stars !== 3)) {
    return fail("gold");
  }
  return { stars, gold };
}

function count(value: unknown, what = "fails"): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return fail(what);
  }
  return value;
}

function object(value: unknown): object {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return fail("object");
  }
  return value;
}

function fail(what: string): never {
  throw new Error(`bad save: ${what}`);
}
