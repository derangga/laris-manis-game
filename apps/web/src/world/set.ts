// Everything of one world that the shift, result and closed screens show.
import type { Story } from "../story/before";
import type * as Closed from "@laris/art/closed";
import type { Drawing } from "@laris/art/format";
import type { regulars } from "@laris/art/regulars";
import type { Item, Look, ShelfAction } from "@laris/game/customer";
import type { World } from "@laris/game/progress";
import type { ItemKind, StageId } from "@laris/game/stages";
import type { Shift } from "@laris/game/shift";
import type { Element } from "solid-js";
import type { Layout } from "../shift/layout";
import type { Cue } from "../shift/moments";
import type { EffectId } from "../sound/effects";
import type { flatChild } from "../map/flat-child";
import type { VillageMapArt } from "../map/road";
import type { Still } from "../ui/VillagePicture";
import type { TrackName } from "../sound/sound";
import type { BasketArt } from "./basket/art";
import type { BreadArt } from "./bread/art";
import type { City } from "./branch/City";
import type { ProfitBubble, ProfitReport } from "./branch/ProfitReport";
import type { profit } from "./branch/report";
import type { bread, wedding } from "./bread/bread";
import type { change, ChangeDrawings } from "./change/change";
import type { QueueView } from "./basket/QueueView";
import type { lineUp } from "./basket/queues";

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
  // Strung under the awning, for a holiday.
  readonly flags?: Drawing;
};

export type Evening = Pick<
  typeof Closed,
  "closedSign" | "duskShade" | "duskSky" | "duskVillage" | "lamp" | "lampGlow" | "rollingDoor"
> & {
  // The lit windows over the village.
  readonly duskWindows?: Drawing;
  // The frame of the shop's own window, over its dusk and under the blind.
  readonly duskFrame?: Drawing;
};

// The awning's color, which the jar's lid has too (design/rules.md).
export type AwningColor = "red" | "tarp" | "pink" | "purple" | "orange" | "sogan";

// The drawing is for the flat look.
type Good = { readonly drawing?: Drawing; readonly name: () => string };
// The parts of the regulars. Only the names count, not the colors of each part.
type Person = Readonly<Record<keyof typeof regulars.ibu, Drawing>>;
type Faces = Readonly<Record<"calm" | "sad" | "happy", Drawing>>;

type Bakery = typeof bread;
// The pictures of an order, as one look draws them. Each view takes its own world's from it.
export type OrderArt = BreadArt | BasketArt;
// What a world with sums of its own puts on the shift screen, in place of the items on the counter.
export type OrderParts = Pick<
  Bakery,
  "Bubble" | "looks" | "said" | "receipt" | "padLabels" | "guide" | "help" | "Blocks" | "sum"
> &
  // Only where the order is packed first.
  Partial<Pick<Bakery, "heard" | "holds" | "parcel" | "solve">> & {
    // onShelf: only where a price may be missing.
    readonly View: (
      props: Parameters<Bakery["View"]>[0] & {
        readonly onShelf: (action: ShelfAction) => void;
        readonly layout: Layout;
        // The shift clock as the screen shows it.
        readonly now: { readonly hud: { readonly clock: string | null } };
      },
    ) => Element;
    // `art`, `gift` and `belt` are drawings: absent until loadDrawings.
    readonly art?: OrderArt;
    // The same for the 3D look, in the base set.
    readonly solidArt?: OrderArt;
    // A closed box, drawn on the canvas.
    readonly gift?: Drawing;
    // What is said of a scanned item. Absent: its name and price.
    readonly priceSaid?: (item: Item) => string;
    // The sound of a first tap on an item. Absent: `price`.
    readonly scan?: EffectId;
    // Sounds of its own for what a change of the shift brings.
    readonly cues?: (before: Shift, after: Shift, now: number) => ReadonlyArray<Cue>;
    // Drawn on the counter, under the bag and the money. It ends at `end` from the left.
    readonly belt?: { readonly drawing: Drawing; readonly end: (layout: Layout) => number };
    // What the stages with two queues need.
    readonly queues?: { readonly lineUp: typeof lineUp; readonly View: typeof QueueView };
  };

// A map as drawings, back to front.
export type Road = {
  readonly back: Drawing;
  readonly walked: ReadonlyArray<Drawing>;
  readonly ahead: ReadonlyArray<Drawing>;
  // The way to the next world, at the end of the road.
  readonly gate: Drawing;
  readonly front: Drawing;
  readonly child: typeof flatChild;
};

export type CityName = typeof City;

// What the map screen shows of one world, on an 844 x 390 drawing.
export type WorldMap = {
  readonly world: World<StageId>;
  readonly title: () => string;
  // The label of the way back to the world before. Absent: the first world, back to the title.
  readonly back?: () => string;
  readonly stageName: (stage: StageId) => string;
  // The line of each stage card.
  readonly about: Readonly<Partial<Record<StageId, () => string>>>;
  // The name of the city above each stage. Absent: the stages are in no city.
  readonly cities?: Readonly<Partial<Record<StageId, () => string>>>;
  // Draws one. It comes with the map, so that it is not in the first download.
  readonly City?: CityName;
  // The circle of each stage.
  readonly spots: ReadonlyArray<readonly [x: number, y: number]>;
  // How far left of the first stage the child stands on the road of a village. Absent: 60.
  readonly firstLeft?: number;
  // How much lower the child stands at the first stage.
  readonly firstDrop?: number;
  // The road as drawings. Absent: this world has `village`.
  readonly road?: Road;
  // The road in the look of the village, and its drawings, which only `?look=2d` downloads.
  readonly village?: VillageMapArt;
  readonly flatRoad?: () => Promise<{ readonly road: Road }>;
  readonly badge: {
    readonly art: Drawing;
    readonly label: () => string;
    // Where it hangs on the shop. Absent: [142, 96].
    readonly spot?: readonly [x: number, y: number];
  };
  readonly gate: {
    readonly x: number;
    readonly y: number;
    // Of the next world.
    readonly name: () => string;
    // What the open button says to a screen reader. Absent: "Buka" and the name.
    readonly open?: () => string;
    // Its width, and how far from the right edge of a small phone its left side stops.
    readonly box?: readonly [width: number, room: number];
    // The locked sign too stays inside a small phone.
    readonly inside?: boolean;
  };
};

export type WorldSet = {
  // Absent, as the drawings of the goods, people and change: the set of a world that is 3D has them
  // only after loadDrawings.
  readonly shop?: ShopArt;
  // Brings the whole set, for the flat look.
  readonly drawings?: () => Promise<WorldSet>;
  // A "Tutup" sign that both looks show. Absent: the evening's.
  readonly closedSign?: Drawing;
  // The stages whose shop looks different during the shift.
  readonly shops?: Readonly<Partial<Record<StageId, ShopArt>>>;
  // The same for the result and closed screens.
  readonly endShops?: Readonly<Partial<Record<StageId, ShopArt>>>;
  // Absent: the warung's, which comes with the results and is not in the first download.
  readonly evening?: Evening;
  readonly goods: Readonly<Partial<Record<ItemKind, Good>>>;
  readonly people?: Readonly<Partial<Record<Look, Person>>>;
  // For those who do not have the shared faces.
  readonly ownFaces?: Readonly<Partial<Record<Look, Faces>>>;
  readonly color: AwningColor;
  // Absent, as the next three: the warung's, which its screens have themselves.
  readonly map?: WorldMap;
  // The scenes of this world, as story/market.tsx. `map`: before the world's first visit. A stage:
  // before the shift there, after "Mulai". `end`: after the world's last stage.
  readonly scenes?: Readonly<
    Partial<Record<"map" | "end" | StageId, () => Promise<{ readonly story: Story }>>>
  >;
  // The color of the ropes the board hangs on.
  readonly rope?: "palm-trunk-shade" | "bake-wood-shade" | "tray-shade";
  // Nenek's lines after 2 stars and after a failed shift.
  readonly tips?: {
    readonly two: (stage: StageId) => string;
    readonly closed: (stage: StageId) => string;
  };
  readonly badge?: {
    readonly art: Drawing;
    readonly title: () => string;
    readonly people: readonly [Look, Look];
    // The screen as a picture in the look of the village, with everyone in it.
    readonly village?: Still;
  };
  readonly music: TrackName;
  // The stages with a track of their own, in place of `music`.
  readonly tracks?: Readonly<Partial<Record<StageId, TrackName>>>;
  // Sets the music's tempo for how many wait. Absent: it never changes.
  readonly pace?: (waiting: number) => void;
  // Absent: the customers pay the exact total.
  readonly change?: typeof change & Partial<ChangeDrawings>;
  // Absent: each item is one piece, drawn on the counter with its price tag.
  readonly order?: OrderParts;
  // Absent: a passed shift goes straight to the results.
  readonly report?: typeof profit & {
    readonly View: typeof ProfitReport;
    readonly Bubble: typeof ProfitBubble;
  };
  // Absent: no stage of this world is a wedding.
  readonly wedding?: typeof wedding;
};

// A set that has all the goods and people of its world, with their drawings.
export type SetWith<Kind extends ItemKind, Who extends Look> = WorldSet & {
  readonly shop: ShopArt;
  readonly ownFaces: Readonly<Partial<Record<Look, Faces>>>;
  readonly goods: Readonly<Record<Kind, Required<Good>>>;
  readonly people: Readonly<Record<Who, Person>>;
};
