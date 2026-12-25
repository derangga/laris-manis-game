import { colors } from "./colors";
import type { ColorName } from "./colors";
import { isColorName, isGradient } from "./format";
import type { Color, Drawing, Gradient, Path } from "./format";

function valueOf(name: ColorName) {
  const value = colors[name];
  if (!value) {
    throw new Error(`No color ${name}: its drawing must import later-colors`);
  }
  return value;
}

function css(color: Color) {
  if (isColorName(color)) {
    return valueOf(color);
  }
  const [name, opacity] = color;
  const value = valueOf(name);
  // A token is either #rrggbb or rgba().
  const [red, green, blue, alpha = 1] = value.startsWith("#")
    ? [1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16))
    : value
        .slice(value.indexOf("(") + 1, -1)
        .split(",")
        .map(Number);
  return `rgba(${red}, ${green}, ${blue}, ${Math.round(alpha * opacity * 1000) / 1000})`;
}

function paint(fill: Color | Gradient) {
  if (!isGradient(fill)) {
    return css(fill);
  }
  return { ...fill, stops: fill.stops.map(([offset, color]) => [offset, css(color)] as const) };
}

function resolve({ d, fill, stroke, blur, opacity }: Path) {
  return {
    d,
    ...(blur && { blur }),
    ...(opacity !== undefined && { opacity }),
    ...(fill && { fill: paint(fill) }),
    ...(stroke && { stroke: { ...stroke, color: css(stroke.color) } }),
  };
}

// The shape the renderer paints, with every color name resolved.
export function toTile({ box, pivot, paths }: Drawing) {
  return { box, pivot, paths: paths.map(resolve) };
}
