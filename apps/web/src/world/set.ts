// Everything of one world that the shift, result and closed screens show.
import type { Story } from "../story/before";
import type { Drawing } from "@laris/art/format";
import type { Item, ShelfAction } from "@laris/game/customer";
import type { World } from "@laris/game/progress";
import type { ItemKind, StageId } from "@laris/game/stages";
import type { Shift } from "@laris/game/shift";
import type { Element } from "solid-js";
import type { Layout } from "../shift/layout";
import type { Cue } from "../shift/moments";
import type { EffectId } from "../sound/effects";
import type { VillageMapArt } from "../map/road";
import type { Still } from "../ui/VillagePicture";
import type { TrackName } from "../sound/sound";
import type { BasketArt } from "./basket/art";
import type { BreadArt } from "./bread/art";
import type { City } from "./branch/City";
import type { ProfitBubble, ProfitReport } from "./branch/ProfitReport";
import type { profit } from "./branch/report";
import type { bread, wedding } from "./bread/bread";
import type { change } from "./change/change";
import type { QueueView } from "./basket/QueueView";
import type { lineUp } from "./basket/queues";

// The awning's color, which the jar's lid has too (design/rules.md).
export type AwningColor = "red" | "tarp" | "pink" | "purple" | "orange" | "sogan";

type Good = { readonly name: () => string };
type Bakery = typeof bread;
// The pictures of an order. Each view takes its own world's from it.
export type OrderArt = BreadArt | BasketArt;
// What a world with sums of its own puts on the shift screen, in place of the items on the counter.
export type OrderParts = Pick<
  Bakery,
  "Bubble" | "said" | "receipt" | "padLabels" | "guide" | "help" | "Blocks" | "sum"
> &
  // Only where the order is packed first.
  Partial<Pick<Bakery, "heard" | "holds" | "solve">> & {
    // onShelf: only where a price may be missing.
    readonly View: (
      props: Parameters<Bakery["View"]>[0] & {
        readonly onShelf: (action: ShelfAction) => void;
        readonly layout: Layout;
        // The shift clock as the screen shows it.
        readonly now: { readonly hud: { readonly clock: string | null } };
      },
    ) => Element;
    readonly art: OrderArt;
    // What is said of a scanned item. Absent: its name and price.
    readonly priceSaid?: (item: Item) => string;
    // The sound of a first tap on an item. Absent: `price`.
    readonly scan?: EffectId;
    // Sounds of its own for what a change of the shift brings.
    readonly cues?: (before: Shift, after: Shift, now: number) => ReadonlyArray<Cue>;
    // What the stages with two queues need.
    readonly queues?: { readonly lineUp: typeof lineUp; readonly View: typeof QueueView };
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
  // The road and its picture.
  readonly village: VillageMapArt;
  readonly badge: {
    readonly art: Drawing;
    readonly label: () => string;
    // Where it hangs on the shop.
    readonly spot: readonly [x: number, y: number];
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
  // A "Tutup" sign. Absent: the warung's, which comes with the results and is not in the first
  // download.
  readonly closedSign?: Drawing;
  readonly goods: Readonly<Partial<Record<ItemKind, Good>>>;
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
    // The screen as a picture, with everyone in it.
    readonly village: Still;
  };
  readonly music: TrackName;
  // The stages with a track of their own, in place of `music`.
  readonly tracks?: Readonly<Partial<Record<StageId, TrackName>>>;
  // Sets the music's tempo for how many wait. Absent: it never changes.
  readonly pace?: (waiting: number) => void;
  // Absent: the customers pay the exact total.
  readonly change?: typeof change;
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
