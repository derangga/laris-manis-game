import { isStageId, STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import type { Best, Progress } from "@laris/game/progress";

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
  readonly failsInARow: Readonly<Partial<Record<StageId, number>>>;
  readonly settings: Settings;
  readonly profileId: string | null;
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

// Strict on types and impossible values. Unknown keys and stage ids are dropped.
function check(raw: object): SaveData {
  const { player, progress, failsInARow, settings, profileId } = raw as Record<string, unknown>;
  const { timer, sound, music } = object(settings) as Record<string, unknown>;
  if (player !== null && player !== "bimo" && player !== "tala") {
    return fail("player");
  }
  if (profileId !== null && typeof profileId !== "string") {
    return fail("profileId");
  }
  if (typeof timer !== "boolean" || typeof sound !== "boolean" || typeof music !== "boolean") {
    return fail("settings");
  }
  return {
    player,
    progress: stages(progress, best),
    failsInARow: stages(failsInARow, count),
    settings: { timer, sound, music },
    profileId,
  };
}

function stages<T>(value: unknown, entry: (value: unknown) => T): Partial<Record<StageId, T>> {
  const from = object(value) as Record<string, unknown>;
  const to: Partial<Record<StageId, T>> = {};
  for (const id of Object.keys(STAGES).filter(isStageId)) {
    if (Object.hasOwn(from, id)) {
      to[id] = entry(from[id]);
    }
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

function count(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    return fail("fails");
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
