import type { Drawing } from "@laris/art/format";
import { toTile } from "@laris/art/tile";
import { paintAtlas } from "@laris/renderer/paint";
import type { Tile } from "@laris/renderer/sprite";
import { Show } from "solid-js";
import { present } from "../../present";
import { Layers } from "../../ui/layers";
import { artGroups } from "./art-views";
import type { ArtGroup } from "./art-views";
import { groups } from "./views";
import type { View } from "./views";

const BACKGROUNDS = {
  sky: "linear-gradient(#6fd0da, #ddf5ea)",
  wood: "linear-gradient(#e9a41f, #ffcf57)",
  wall: "#18a5a0",
  cream: "#fff4dc",
};

const ROW = {
  display: "flex",
  "flex-wrap": "wrap",
  "align-items": "flex-end",
  gap: "16px",
  padding: "16px",
} as const;

// The number on the corner of a box of 10.
const TEN = {
  position: "absolute",
  right: "-3px",
  top: "-7px",
  "box-sizing": "border-box",
  "min-width": "24px",
  border: "2px solid #12363a",
  "border-radius": "7px",
  background: "#ffffff",
  font: "900 14px/17px var(--font-game)",
  "text-align": "center",
} as const;

function ArtSection(props: ArtGroup) {
  return (
    <section>
      <h2>{props.title}</h2>
      <div style={{ ...ROW, background: BACKGROUNDS[props.background] }}>
        {props.views.map((view) => (
          <figure style={{ margin: "0" }}>
            <div
              style={{
                position: "relative",
                overflow: view.whole ? "visible" : "hidden",
                // Room for arms, ropes and ribbons that reach outside their box.
                margin: view.whole ? "40px 40px 24px" : "0",
                width: `${view.width}px`,
                height: `${view.height}px`,
              }}
            >
              <Layers layers={view.layers} />
              {view.picture && <img src={view.picture} alt="" width="100%" height="100%" />}
              <Show when={view.souvenir}>
                {(souvenir) => (
                  <>
                    <img
                      src={souvenir()}
                      alt=""
                      width={view.width * 0.5}
                      style={{
                        position: "absolute",
                        left: `${view.width * 0.22}px`,
                        top: `${view.width * 0.42}px`,
                      }}
                    />
                    <span style={TEN}>10</span>
                  </>
                )}
              </Show>
              {view.texts?.map(({ text, x, top, size }) => (
                <span
                  style={{
                    position: "absolute",
                    left: `${x}px`,
                    top: `${top}px`,
                    transform: "translateX(-50%)",
                    font: `900 ${size}px/34px var(--font-game)`,
                  }}
                >
                  {text}
                </span>
              ))}
            </div>
            <figcaption style={{ background: "#ffffff", width: "max-content" }}>
              {view.label}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const tiles = new Map<Drawing, Tile>();
function tileOf(drawing: Drawing) {
  let tile = tiles.get(drawing);
  if (!tile) {
    tiles.set(drawing, (tile = toTile(drawing)));
  }
  return tile;
}

// Paints through the game's own atlas, then copies each region as the sprite batch would.
function paint(canvas: HTMLCanvasElement, { width, height, items }: View) {
  const ratio = devicePixelRatio;
  canvas.width = Math.ceil(width * ratio);
  canvas.height = Math.ceil(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const context = present(canvas.getContext("2d"), "a 2d context");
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
    const { canvas: sheet, regions } = present(
      atlases.get(Math.max(scaleX, scaleY) * ratio),
      "an atlas",
    );
    const region = present(regions.get(tileOf(drawing)), "a region");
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
      {artGroups.map((group) => (
        <ArtSection {...group} />
      ))}
      {groups.map(({ title, background, views }) => (
        <section>
          <h2>{title}</h2>
          <div style={{ ...ROW, background: BACKGROUNDS[background] }}>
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
