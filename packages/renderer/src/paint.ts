import { packAtlas, region } from "./atlas";
import type { Region } from "./atlas";
import type { Gradient, Shape, Tile } from "./sprite";

function fillPath(context: CanvasRenderingContext2D, path: Path2D, fill: string | Gradient) {
  if (typeof fill === "string") {
    context.fillStyle = fill;
    context.fill(path);
    return;
  }
  context.save();
  let gradient;
  if (fill.kind === "linear") {
    gradient = context.createLinearGradient(...fill.from, ...fill.to);
  } else {
    // A canvas draws round gradients only, so clip to the path and then stretch the space.
    const [x, y] = fill.center;
    const [rx, ry] = fill.radius;
    context.clip(path);
    context.translate(x, y);
    context.scale(1, ry / rx);
    gradient = context.createRadialGradient(0, 0, 0, 0, 0, rx);
  }
  for (const stop of fill.stops) {
    gradient.addColorStop(...stop);
  }
  context.fillStyle = gradient;
  if (fill.kind === "linear") {
    context.fill(path);
  } else {
    context.fillRect(-fill.radius[0], -fill.radius[0], fill.radius[0] * 2, fill.radius[0] * 2);
  }
  context.restore();
}

// Only the shadow of what `draw` paints, blurred, where the shape itself would be. Safari has no
// canvas filter before version 18, so the shape is drawn off the canvas and casts it back.
function paintSoft(
  context: CanvasRenderingContext2D,
  color: string,
  blur: number,
  draw: () => void,
) {
  context.save();
  const { a, b, c, d, e, f } = context.getTransform();
  const away = context.canvas.width;
  context.setTransform(a, b, c, d, e + away, f);
  context.shadowColor = color;
  // Shadows ignore the transform, and their blur is twice the standard deviation.
  context.shadowBlur = 2 * blur * Math.hypot(a, b);
  context.shadowOffsetX = -away;
  // Opaque, so the shadow keeps the alpha of its own color.
  context.fillStyle = context.strokeStyle = "#000";
  draw();
  context.restore();
}

function strokePath(
  context: CanvasRenderingContext2D,
  path: Path2D,
  { width, cap, join }: NonNullable<Shape["stroke"]>,
) {
  context.lineWidth = width;
  context.lineCap = cap ?? "butt";
  context.lineJoin = join ?? "miter";
  context.stroke(path);
}

export function paintShape(context: CanvasRenderingContext2D, { d, fill, stroke, blur }: Shape) {
  const path = new Path2D(d);
  if (blur && typeof fill === "string") {
    paintSoft(context, fill, blur, () => context.fill(path));
  } else if (fill) {
    fillPath(context, path, fill);
  }
  if (!stroke) {
    return;
  }
  if (blur) {
    paintSoft(context, stroke.color, blur, () => strokePath(context, path, stroke));
  } else {
    context.strokeStyle = stroke.color;
    strokePath(context, path, stroke);
  }
}

export function paintAtlas(atlas: number, tiles: ReadonlyArray<Tile>, pixelRatio: number) {
  const sizes = tiles.map((tile) => ({
    width: Math.ceil(tile.box[2] * pixelRatio),
    height: Math.ceil(tile.box[3] * pixelRatio),
  }));
  const sheet = packAtlas(sizes);
  const canvas = document.createElement("canvas");
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("No 2D canvas to paint the atlas on");
  }
  const regions = new Map<Tile, Region>();
  for (const [index, tile] of tiles.entries()) {
    const pixels = { ...sizes[index]!, ...sheet.places[index]! };
    const [left, top, width, height] = tile.box;
    context.save();
    context.translate(pixels.x, pixels.y);
    context.scale(pixels.width / width, pixels.height / height);
    context.translate(-left, -top);
    context.beginPath();
    context.rect(left, top, width, height);
    context.clip();
    for (const shape of tile.shapes) {
      paintShape(context, shape);
    }
    context.restore();
    regions.set(tile, region(atlas, tile, pixels, sheet));
  }
  return { canvas, regions };
}
