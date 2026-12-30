// The scenes that "Lihat cerita" shows. Loaded only with import(), with the choosing screen.
import type { StageId } from "@laris/game/stages";
import type { Component } from "solid-js";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import type { SaveData } from "../save/check";

export type Tale = Component<{ onDone: () => void }>;

export type Scene = {
  // As `seen` in the save keeps it.
  readonly name: string;
  // Its heading in docs/game-story.md, or its city.
  readonly title: () => string;
  // The stage it comes before, and `map`: before the world's map, not the shift. `end`: it comes after
  // that stage, not before. Absent: the opening.
  readonly at?: { readonly stage: StageId; readonly map?: true; readonly end?: true };
};

// In the order of the story. Another one is its entry here, its title and the files of its scene.
export const SCENES: ReadonlyArray<Scene> = [
  { name: "opening", title: m.story_title_opening },
  { name: "market", title: m.story_title_market, at: { stage: "2-1", map: true } },
  { name: "bakery", title: m.story_title_bakery, at: { stage: "3-1", map: true } },
  { name: "wedding", title: m.story_title_wedding, at: { stage: "3-4" } },
  { name: "minimarket", title: m.story_title_minimarket, at: { stage: "4-1", map: true } },
  { name: "hypermarket", title: m.story_title_hypermarket, at: { stage: "5-1", map: true } },
  { name: "grandopening", title: m.story_title_grandopening, at: { stage: "5-1" } },
  { name: "branches", title: m.story_title_branches, at: { stage: "6-1", map: true } },
  { name: "bandung", title: m.city_bandung, at: { stage: "6-1" } },
  { name: "yogya", title: m.city_yogya, at: { stage: "6-2" } },
  { name: "bali", title: m.city_bali, at: { stage: "6-3" } },
  { name: "jakarta", title: m.city_jakarta, at: { stage: "6-4" } },
  { name: "ending", title: m.gate_home, at: { stage: "6-4", end: true } },
];

// The scenes the child has reached: seen, or with a star on the stage it comes before, so that one
// passed before the scene came to the game counts. An open stage is not enough: no title gives the
// story away. A scene after a stage takes only the star.
export function reached({ seen, progress }: SaveData) {
  return SCENES.filter(
    ({ name, at }) => !at || progress[at.stage] || (!at.end && seen?.includes(name)),
  );
}

// A scene as it is told again, so nothing is saved.
export async function tale({ at }: Scene): Promise<Tale> {
  if (!at) {
    return (await import("../opening/OpeningScreen")).OpeningScreen;
  }
  const [{ loadMapSet }, { storyAgain }] = await Promise.all([
    import("../shift/Play"),
    import("./before"),
  ]);
  const set = await loadMapSet(at.stage);
  const before = at.map ? "map" : at.stage;
  return storyAgain(present(set.scenes?.[at.end ? "end" : before], "a scene"));
}
