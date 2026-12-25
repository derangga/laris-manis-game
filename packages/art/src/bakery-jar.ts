import type { ColorName } from "./colors";
import { isColorName, isGradient } from "./format";
import type { Color, Drawing, Path } from "./format";
import { jarFront } from "./jar";

type Colors = Partial<Record<ColorName, ColorName>>;

const swap = (color: Color, colors: Colors): Color =>
  isColorName(color) ? (colors[color] ?? color) : color;

const repaint = ({ fill, stroke, ...path }: Path, colors: Colors): Path => ({
  ...path,
  ...(fill && { fill: isGradient(fill) ? fill : swap(fill, colors) }),
  ...(stroke && { stroke: { ...stroke, color: swap(stroke.color, colors) } }),
});

// A drawing with some of its fills and strokes in other colors.
export const repainted = (drawing: Drawing, colors: Colors): Drawing => ({
  ...drawing,
  paths: drawing.paths.map((path) => repaint(path, colors)),
});

// The pink lid of World 3. The pool, the back and the coins are those of jar.ts.
export const bakeryJarFront: Drawing = repainted(jarFront, {
  red: "pink",
  "red-shade": "pink-shade",
});
