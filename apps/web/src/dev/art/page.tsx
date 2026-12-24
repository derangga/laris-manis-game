import type { Drawing } from "@laris/art/format";
import { toTile } from "@laris/art/tile";
import { paintAtlas } from "@laris/renderer/paint";
import type { Tile } from "@laris/renderer/sprite";
import { groups, type View } from "./views";

const BACKGROUNDS = {
  sky: "linear-gradient(#6fd0da, #ddf5ea)",
  wood: "linear-gradient(#e9a41f, #ffcf57)",
  wall: "#18a5a0",
};

const tiles = new Map<Drawing, Tile>();
function tileOf(drawing: Drawing) {
  let tile = tiles.get(drawing);
  if (!tile) tiles.set(drawing, (tile = toTile(drawing)));
  return tile;
}

// Paints through the game's own atlas, then copies each region as the sprite batch would.
function paint(canvas: HTMLCanvasElement, { width, height, items }: View) {
  const ratio = devicePixelRatio;
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const context = canvas.getContext("2d")!;
  context.scale(ratio, ratio);

  // One atlas for each size drawn, so nothing is scaled up and blurred.
  const bySize = Map.groupBy(items, ({ scaleX, scaleY }) => Math.max(scaleX, scaleY) * ratio);
  const atlases = new Map(
    [...bySize].map(([size, group]) => [
      size,
      paintAtlas(0, [...new Set(group.map(({ drawing }) => tileOf(drawing)))], size),
    ]),
  );

  for (const { drawing, x, y, scaleX, scaleY, rotation } of items) {
    const { canvas: sheet, regions } = atlases.get(Math.max(scaleX, scaleY) * ratio)!;
    const region = regions.get(tileOf(drawing))!;
    context.save();
    context.translate(x, y);
    context.rotate(rotation);
    context.scale(scaleX, scaleY);
    // A region starts and ends half a pixel inside its picture.
    context.drawImage(
      sheet,
      region.u0 * sheet.width - 0.5,
      region.v0 * sheet.height - 0.5,
      (region.u1 - region.u0) * sheet.width + 1,
      (region.v1 - region.v0) * sheet.height + 1,
      -region.pivotX,
      -region.pivotY,
      region.width,
      region.height,
    );
    context.restore();
  }
}

export default function ArtPage() {
  return (
    <main
      style={{
        position: "fixed",
        inset: "0",
        overflow: "auto",
        padding: "16px",
        background: "#ffffff",
        color: "#12363a",
        font: "12px/1.4 system-ui, sans-serif",
      }}
    >
      {groups.map(({ title, background, views }) => (
        <section>
          <h2>{title}</h2>
          <div
            style={{
              display: "flex",
              "flex-wrap": "wrap",
              "align-items": "flex-end",
              gap: "16px",
              padding: "16px",
              background: BACKGROUNDS[background],
            }}
          >
            {views.map((view) => (
              <figure style={{ margin: "0" }}>
                <canvas ref={(canvas) => paint(canvas, view)} style={{ display: "block" }} />
                <figcaption style={{ background: "#ffffff", width: "max-content" }}>
                  {view.label}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
