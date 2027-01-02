import { merge, raises } from "@laris/game/progress";
import type { Outcome, Progress } from "@laris/game/progress";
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

// The stars and the choice that the account has.
export type Cloud = {
  readonly profileId: string;
  readonly player: Player | null;
  readonly progress: Progress;
};

// Whether two have the same results, so that neither would raise the other.
export const sameStars = (a: Progress, b: Progress) =>
  Object.keys(raises(a, b)).length === 0 && Object.keys(raises(b, a)).length === 0;

type SaveStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Change = (data: SaveData) => SaveData;

// The child's part goes, and the clear is counted.
const cleared = ({ settings, clears = 0 }: SaveData): SaveData => ({
  ...fresh(),
  settings,
  clears: clears + 1,
});

// `open` is a function because reading `localStorage` itself can throw. `changed` hears of each passed
// shift and each choice of a child, for the account.
export function createSave(
  open: () => SaveStorage,
  upgrades: Upgrades = {},
  changed: (data: SaveData) => void = () => {},
) {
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
    // Stars and scenes also come from memory, so nothing earned is lost. Only for a save joined to the
    // same profile as before: else another instance may have cleared it, and memory must not undo that.
    const same =
      stored.profileId !== null &&
      stored.profileId === current.data.profileId &&
      ours.profileId === current.data.profileId;
    const progress = same ? merge(ours.progress, current.data.progress) : ours.progress;
    const seen = [...new Set([...(ours.seen ?? []), ...((same && current.data.seen) || [])])];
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

  // The copy of a damaged save goes with a cleared save. That of a save that is still stored stays.
  function dropBroken() {
    if (!current.cannotSave) {
      try {
        open().removeItem(BROKEN_KEY);
      } catch {
        // Blocked: the copy of a damaged save stays.
      }
    }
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
      if (stars > 0) {
        changed(current.data);
      }
    },
    setPlayer(player: Player) {
      // A guest's choice needs no mark, as it was never sent.
      write((data) => ({
        ...data,
        player,
        playerToSend: data.profileId === null ? undefined : true,
      }));
      changed(current.data);
    },
    // The account's answer to what `asked` held. A save that was cleared or joined elsewhere since is
    // left as it is.
    join(asked: SaveData, cloud: Cloud) {
      write((data) => {
        // Cleared since, also where the same stars are back.
        const gone =
          data.clears !== asked.clears ||
          Object.keys(raises(asked.progress, data.progress)).length > 0;
        if (gone || (data.profileId !== asked.profileId && data.profileId !== cloud.profileId)) {
          return data;
        }
        // A save that is not joined yet, a guest's or another account's, never sent its choice there,
        // and a choice made since the request is newer than the answer. Both stay, and wait to be sent.
        const newer =
          data.profileId !== cloud.profileId
            ? data.player !== cloud.player
            : data.player !== asked.player || (data.playerToSend && !asked.playerToSend);
        const waits = newer && data.player !== null;
        return {
          ...data,
          profileId: cloud.profileId,
          progress: merge(data.progress, cloud.progress),
          player: waits ? data.player : (cloud.player ?? data.player),
          playerToSend: waits ? true : undefined,
        };
      });
    },
    // After a sign-out: clears the child's part of a save, only if the account has all of it.
    clearChild(cloud: Cloud) {
      // The last run of the change is the one on the stored save.
      let all = false;
      write((data) => {
        all =
          data.profileId === cloud.profileId &&
          !data.playerToSend &&
          Object.keys(raises(data.progress, cloud.progress)).length === 0;
        return all ? cleared(data) : data;
      });
      if (all) {
        dropBroken();
      }
    },
    // The account of this profile is deleted: the child's part goes, whatever it holds.
    clearDeleted(profileId: string) {
      let theirs = false;
      write((data) => {
        theirs = data.profileId === profileId;
        return theirs ? cleared(data) : data;
      });
      if (theirs) {
        dropBroken();
      }
    },
    // Before each PUT leaves, so that every tab knows of it.
    // shortcut: while localStorage is full no other tab sees it. Solve it if sign-in shows this happens.
    countPut() {
      write((data) => ({ ...data, puts: (data.puts ?? 0) + 1 }));
    },
    // That PUT was refused. Absent is 0, and the count stops there.
    uncountPut() {
      write((data) => ({ ...data, puts: (data.puts ?? 1) - 1 || undefined }));
    },
    // Takes back a join that the server refused: nothing was written, so the save is a guest's again.
    unjoin(profileId: string) {
      write((data) =>
        data.profileId === profileId ? { ...data, profileId: null, playerToSend: undefined } : data,
      );
    },
    // "Pakai akun": the child's part goes and the account's comes, in one write. A save that is no
    // longer what the parent saw is left as it is.
    replace(shown: SaveData, cloud: Cloud) {
      let replaced = false;
      write((data) => {
        replaced = data.profileId === shown.profileId && sameStars(data.progress, shown.progress);
        const { profileId, player, progress } = cloud;
        return replaced
          ? {
              ...fresh(),
              settings: data.settings,
              clears: data.clears,
              puts: data.puts,
              profileId,
              player,
              progress,
            }
          : data;
      });
      if (replaced) {
        dropBroken();
      }
    },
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
