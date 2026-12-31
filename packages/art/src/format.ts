import type { ColorName } from "./colors";

// A token color, or a token color with its opacity multiplied.
export type Color = ColorName | readonly [name: ColorName, opacity: number];

type Point = readonly [x: number, y: number];
type Stops = ReadonlyArray<readonly [offset: number, color: Color]>;

export type Gradient =
  | { readonly kind: "linear"; readonly from: Point; readonly to: Point; readonly stops: Stops }
  // An ellipse of color around `center`, `radius[0]` wide and `radius[1]` high to the last stop.
  | {
      readonly kind: "radial";
      readonly center: Point;
      readonly radius: Point;
      readonly stops: Stops;
    };

export const isColorName = (fill: Color | Gradient): fill is ColorName => typeof fill === "string";

export const isGradient = (fill: Color | Gradient): fill is Gradient =>
  !isColorName(fill) && "kind" in fill;

export type Path = {
  readonly d: string;
  readonly fill?: Color | Gradient;
  // Of the whole path, so a see-through fill and stroke do not stack where they overlap.
  readonly opacity?: number;
  readonly stroke?: {
    readonly color: Color;
    readonly width: number;
    readonly cap?: "round";
    readonly join?: "round";
    readonly dash?: ReadonlyArray<number>;
  };
};

// Coordinates work like an SVG: `d` and `box` share one space.
export type Drawing = {
  readonly box: readonly [x: number, y: number, width: number, height: number];
  readonly paths: ReadonlyArray<Path>;
};
