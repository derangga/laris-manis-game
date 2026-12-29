// The set of each world. World 1's is in with the shift, the others are downloaded when asked for.
import type { StageId } from "@laris/game/stages";
import { present } from "../present";
import type { WorldSet } from "./set";
import { warung } from "./warung";

const loaded = new Map<string, WorldSet>([["1", warung]]);
const downloads = new Map<string, () => Promise<WorldSet>>([
  ["2", async () => (await import("./market")).market],
  ["3", async () => (await import("./bakery")).bakery],
  ["4", async () => (await import("./minimarket")).minimarket],
  ["5", async () => (await import("./hypermarket")).hypermarket],
  ["6", async () => (await import("./branch")).branch],
]);

const worldIn = (stage: StageId) => stage.slice(0, stage.indexOf("-"));

// The set, if it is in.
export const setFor = (stage: StageId) => loaded.get(worldIn(stage));

export async function loadSet(stage: StageId): Promise<WorldSet> {
  const world = worldIn(stage);
  const set = loaded.get(world) ?? (await present(downloads.get(world), "a set to download")());
  // One that came in meanwhile may have its drawings already.
  const kept = loaded.get(world) ?? set;
  loaded.set(world, kept);
  return kept;
}

// The set with what only the flat look draws.
export async function loadDrawings(stage: StageId): Promise<void> {
  const { drawings } = await loadSet(stage);
  if (drawings) {
    loaded.set(worldIn(stage), await drawings());
  }
}
