// Says that this device may have a session (database design: The sign-in mark). Only its presence
// counts. It is in the first download, as the title needs it at once.
import { createSignal } from "solid-js";

export const ACCOUNT_KEY = "larismanis.account";

type MarkStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// `open` is a function because reading `localStorage` itself can throw.
export function createMark(open: () => MarkStorage) {
  // The copy counts only while storage is blocked or full.
  let there = false;
  let kept = true;
  // Read when it is asked, as another tab may have signed in or out.
  const has = () => {
    if (kept) {
      try {
        there = open().getItem(ACCOUNT_KEY) !== null;
      } catch {
        // Blocked: then the mark lasts for this visit only.
      }
    }
    return there;
  };
  const [marked, setMarked] = createSignal(has());

  // Memory first: a signal read is stale until Solid flushes, and storage may be blocked.
  const put = (next: boolean, write: () => void) => {
    there = next;
    setMarked(next);
    try {
      write();
      kept = true;
    } catch {
      // Full or blocked: sign-in and the game go on.
      kept = false;
    }
  };

  return {
    // For a screen, which follows it.
    marked,
    has,
    // After a change that this page did not make.
    sync: () => void setMarked(has()),
    set: () => put(true, () => open().setItem(ACCOUNT_KEY, "1")),
    remove: () => put(false, () => open().removeItem(ACCOUNT_KEY)),
  };
}

export type Mark = ReturnType<typeof createMark>;

export const mark = createMark(() => localStorage);
