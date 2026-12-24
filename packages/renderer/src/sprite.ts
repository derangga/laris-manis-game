type Point = readonly [x: number, y: number];
type Stops = ReadonlyArray<readonly [offset: number, color: string]>;

export type Gradient =
  | { readonly kind: "linear"; readonly from: Point; readonly to: Point; readonly stops: Stops }
  // An ellipse of color around `center`, `radius[0]` wide and `radius[1]` high to the last stop.
  | {
      readonly kind: "radial";
      readonly center: Point;
      readonly radius: Point;
      readonly stops: Stops;
    };

// Filled first, then stroked, like an SVG.
export type Shape = {
  readonly d: string;
  readonly fill?: string | Gradient;
  // Softens a plain color fill or stroke, as CSS blur() does. In the units of `d`.
  readonly blur?: number;
  readonly stroke?: {
    readonly color: string;
    readonly width: number;
    readonly cap?: "round";
    readonly join?: "round";
  };
};

// One picture in an atlas. Coordinates work like an SVG: `d`, `box` and `pivot` share one space.
export type Tile = {
  readonly box: readonly [x: number, y: number, width: number, height: number];
  // The point that lands on the sprite's x and y, and that it turns and scales around.
  readonly pivot: readonly [x: number, y: number];
  readonly shapes: ReadonlyArray<Shape>;
};

export type Tint = readonly [red: number, green: number, blue: number, alpha: number];

export type Sprite = {
  readonly tile: Tile;
  readonly x: number;
  readonly y: number;
  // Radians, clockwise on screen.
  readonly rotation?: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
  // Multiplies the tile's colors, each from 0 to 1.
  readonly tint?: Tint;
};
