// Everything of one world that the shift, result and closed screens show.
import type * as Closed from "@laris/art/closed";
import type { Drawing } from "@laris/art/format";
import type { regulars } from "@laris/art/regulars";
import type { Look } from "@laris/game/customer";
import type { ItemKind } from "@laris/game/stages";
import type { TrackName } from "../sound/sound";
import type { change } from "./change/change";

export type ShopArt = {
  // Back to front, each placed by the middle of a 612 x 250 sky.
  readonly back: ReadonlyArray<Drawing>;
  readonly postLeft: Drawing;
  readonly postRight: Drawing;
  readonly awningShade: Drawing;
  // Hangs from the awning and sways.
  readonly hang: Drawing;
  readonly counter: Drawing;
  // Repeated across a screen that is wider than it.
  readonly awning: Drawing;
};

export type Evening = Pick<
  typeof Closed,
  | "closedSign"
  | "duskShade"
  | "duskSky"
  | "duskVillage"
  | "duskWindows"
  | "lamp"
  | "lampGlow"
  | "rollingDoor"
>;

// The awning's color, which the jar's lid has too (design/rules.md).
export type AwningColor = "red" | "tarp";

type Good = { readonly drawing: Drawing; readonly name: () => string };
// The parts of the regulars. Only the names count, not the colors of each part.
type Person = Readonly<Record<keyof typeof regulars.ibu, Drawing>>;
type Faces = Readonly<Record<"calm" | "sad" | "happy", Drawing>>;

export type WorldSet = {
  readonly shop: ShopArt;
  // Absent: the warung's, which comes with the results and is not in the first download.
  readonly evening?: Evening;
  readonly goods: Readonly<Partial<Record<ItemKind, Good>>>;
  readonly people: Readonly<Partial<Record<Look, Person>>>;
  // For those who do not have the shared faces.
  readonly ownFaces: Readonly<Partial<Record<Look, Faces>>>;
  readonly color: AwningColor;
  readonly music: TrackName;
  // Sets the music's tempo for how many wait. Absent: no stage of this world has a crowd.
  readonly pace?: (waiting: number) => void;
  // Absent: the customers pay the exact total.
  readonly change?: typeof change;
};

// A set that has all the goods and people of its world.
export type SetWith<Kind extends ItemKind, Who extends Look> = WorldSet & {
  readonly goods: Readonly<Record<Kind, Good>>;
  readonly people: Readonly<Record<Who, Person>>;
};
