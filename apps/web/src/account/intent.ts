// The account that a parent asked to delete, kept over the trip to Google, and for this tab only
// (system design, section 5). It is in the first download, as every return from Google takes it out.
export const INTENT_KEY = "larismanis.delete";

export type Intent = { readonly profileId: string; readonly at: number };

type IntentStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// `open` is a function because reading `sessionStorage` itself can throw.
export function createIntent(open: () => IntentStorage) {
  const remove = () => {
    try {
      open().removeItem(INTENT_KEY);
    } catch {
      // Blocked: then nothing was kept.
    }
  };

  return {
    remove,
    set(profileId: string) {
      try {
        open().setItem(INTENT_KEY, `${Date.now()} ${profileId}`);
      } catch {
        // Blocked: the parent comes back to the ordinary card.
      }
    },
    // Once: it is gone after the first read.
    take(): Intent | undefined {
      let text: string | null = null;
      try {
        text = open().getItem(INTENT_KEY);
      } catch {
        // Blocked.
      }
      remove();
      const [at, profileId] = text?.split(" ") ?? [];
      return profileId ? { profileId, at: Number(at) } : undefined;
    },
  };
}

export const intent = createIntent(() => sessionStorage);
