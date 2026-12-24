export type Shape = { readonly d: string; readonly fill: string };

// One picture in an atlas. Coordinates work like an SVG: `d`, `box` and `pivot` share one space.
export type Tile = {
  readonly box: readonly [x: number, y: number, width: number, height: number];
  // The point that lands on the sprite's x and y, and that it turns and scales around.
  readonly pivot: readonly [x: number, y: number];
  readonly shapes: readonly Shape[];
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
