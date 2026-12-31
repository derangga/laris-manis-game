import { merge } from "@laris/game/progress";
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

type SaveStorage = Pick<Storage, "getItem" | "setItem">;

type Change = (data: SaveData) => SaveData;

// `open` is a function because reading `localStorage` itself can throw.
export function createSave(open: () => SaveStorage, upgrades: Upgrades = {}) {
  // Changes of this game that the stored save does not have yet.
  let pending: Array<Change> = [];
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

  // Another open instance may have saved since, so only our pending changes go on top of its save.
  function sync() {
    const stored = load();
    if (!stored) {
      return;
    }
    const ours = pending.reduce((data, change) => change(data), stored);
    // Stars and scenes also come from memory, so nothing earned is lost.
    const progress = merge(stored.progress, current.data.progress);
    const seen = [...new Set([...(ours.seen ?? []), ...(current.data.seen ?? [])])];
    const data = { ...ours, progress, ...(seen.length > 0 && { seen }) };
    current = { ...current, data };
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
    pending.push(change);
    try {
      sync();
      open().setItem(KEY, JSON.stringify({ version: VERSION, ...current.data }));
      pending = [];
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
    // Takes only the switches that were turned, so the others stay as another instance left them.
    setSettings: (part: Partial<Settings>) =>
      write((data) => ({ ...data, settings: { ...data.settings, ...part } })),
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
