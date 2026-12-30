import { isStageId } from "@laris/game/stages";
import type { TrackName } from "./tracks";

/** The music of a screen. Undefined: what plays goes on, or the screen decides, as a shift does.
 * A scene goes on with the music before it, and the ending brings its own. */
export function musicOf(screen: string, loading: boolean): TrackName | null | undefined {
  if (screen === "badge") {
    return null;
  }
  // While the badge or the ending is on its way to the map, so that no map music comes before it.
  if (screen === "story" || isStageId(screen) || (screen === "map" && loading)) {
    return undefined;
  }
  return "map";
}
