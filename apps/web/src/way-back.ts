// Where a parent left the game for /tentang, /ketentuan or /privasi. Those pages have no script and
// link to "/", so the game itself has to know where to go on. For this tab only.
import { isStageId } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";

export const WAY_BACK_KEY = "larismanis.back";

export type Left = {
  // The first stage of the world whose map was shown. Without it, the title.
  readonly map?: StageId | undefined;
  // The cards that were open.
  readonly settings: boolean;
  readonly account: boolean;
};

type TabStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

// `open` is a function because reading `sessionStorage` itself can throw.
export function createWayBack(open: () => TabStorage) {
  return {
    set({ map, settings, account }: Left) {
      const words = [map, settings && "settings", account && "account"];
      try {
        open().setItem(WAY_BACK_KEY, words.filter(Boolean).join(" "));
      } catch {
        // Blocked: the parent comes back to the title.
      }
    },
    // Once: it is gone after the first read, so a reload starts at the title.
    take(): Left | undefined {
      try {
        const words = open().getItem(WAY_BACK_KEY)?.split(" ");
        open().removeItem(WAY_BACK_KEY);
        return (
          words && {
            map: words.find(isStageId),
            settings: words.includes("settings"),
            account: words.includes("account"),
          }
        );
      } catch {
        return undefined;
      }
    },
  };
}

export const wayBack = createWayBack(() => sessionStorage);
