import { merge, WORLDS } from "@laris/game/progress";
import type { Outcome } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal } from "solid-js";
import { fresh, parse, VERSION } from "./check";
import type { Player, SaveData, Settings, Upgrades } from "./check";

export type { Player, SaveData, Settings };

export const KEY = "larismanis.save";
export const BROKEN_KEY = "larismanis.save.broken";

export type SaveState = {
  readonly data: SaveData;
  // The last read or write failed, so progress is only in memory.
  readonly cannotSave: boolean;
  // A stored save could not be read and was copied aside. Usually at the start, which is then fresh.
  readonly damaged: boolean;
};

const PLAYABLE = new Set<string>(WORLDS.flatMap(({ stages }) => stages));

type SaveStorage = Pick<Storage, "getItem" | "setItem">;

type Change = (data: SaveData) => SaveData;

// `open` is a function because reading `localStorage` itself can throw.
export function createSave(open: () => SaveStorage, upgrades: Upgrades = {}) {
  // Changes made before the stored save was ever read, to apply on top of it. Then undefined.
  let unread: Array<Change> | undefined = [];
  let current: SaveState = { data: fresh(), cannotSave: false, damaged: false };

  // Throws when storage cannot be used, so nothing is written over a save we did not see.
  function load(): SaveData | undefined {
    const storage = open();
    const text = storage.getItem(KEY);
    if (text === null) {
      return undefined;
    }
    try {
      return parse(text, upgrades);
    } catch {
      current = { ...current, damaged: true };
      // The original stays until its copy is made.
      storage.setItem(BROKEN_KEY, text);
      return undefined;
    }
  }

  // Another open instance may have saved since, so its stars are merged in.
  function sync() {
    const stored = load();
    if (stored) {
      const ours = unread ? unread.reduce((data, change) => change(data), stored) : current.data;
      const progress = merge(stored.progress, current.data.progress);
      // This version never changes a stage it cannot open, so the stored count is the newest.
      const later = Object.entries(stored.failsInARow).filter(([id]) => !PLAYABLE.has(id));
      const failsInARow = { ...ours.failsInARow, ...Object.fromEntries(later) };
      const seen = [...new Set([...(stored.seen ?? []), ...(ours.seen ?? [])])];
      const data = { ...ours, progress, failsInARow, ...(seen.length > 0 && { seen }) };
      current = { ...current, data };
    }
    unread = undefined;
  }

  try {
    sync();
  } catch {
    current = { ...current, cannotSave: true };
  }

  const [state, setState] = createSignal(current);

  // `current` is the truth: a signal read is stale until Solid flushes.
  function write(change: Change) {
    current = { ...current, data: change(current.data) };
    unread?.push(change);
    try {
      sync();
      open().setItem(KEY, JSON.stringify({ version: VERSION, ...current.data }));
      current = { ...current, cannotSave: false };
    } catch {
      // Full or blocked: the game goes on with what is in memory.
      current = { ...current, cannotSave: true };
    }
    setState(current);
  }

  return {
    state,
    // A stopped shift has no outcome, so it never gets here.
    finishShift(stage: StageId, { stars, gold }: Outcome) {
      write((data) => {
        const { progress, failsInARow } = data;
        if (stars === 0) {
          const fails = (failsInARow[stage] ?? 0) + 1;
          return { ...data, failsInARow: { ...failsInARow, [stage]: fails } };
        }
        return {
          ...data,
          progress: merge(progress, { [stage]: { stars, gold } }),
          failsInARow: { ...failsInARow, [stage]: 0 },
        };
      });
    },
    setPlayer: (player: Player) => write((data) => ({ ...data, player })),
    setSettings: (settings: Settings) => write((data) => ({ ...data, settings })),
    seeScene: (name: string) =>
      write((data) => ({ ...data, seen: [...new Set([...(data.seen ?? []), name])] })),
    // With what another open instance has saved since.
    latest() {
      try {
        sync();
        setState(current);
      } catch {
        // Unreadable for now: what is in memory counts.
      }
      return current.data;
    },
  };
}

/** Asks the browser not to clear the save. It may refuse, and some have no such function. */
export function keepData(manager: Partial<Pick<StorageManager, "persist">> | undefined) {
  try {
    manager?.persist?.().catch(() => {});
  } catch {
    // The game works the same without it.
  }
}
