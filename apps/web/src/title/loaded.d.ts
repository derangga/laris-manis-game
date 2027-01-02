// Of the loading screen, put in by the script of index.html. Only `var` puts a name on globalThis.
/* oxlint-disable no-var */
declare var loaded:
  | ((step: "game" | "picture" | "village" | "model" | "title", part?: number) => void)
  | undefined;
declare var titleIn: Promise<void>;
// The size of world/village.glb on disk, put in by vite.config.ts.
declare const __VILLAGE_BYTES__: number;
