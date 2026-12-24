// Art placed by hand on a screen, as the mockup places its parts.
import type { Drawing } from "@laris/art/format";
import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import { Art } from "../art/Art";

// One <Art>, in CSS pixels of its view.
export type Layer = {
  readonly drawings: ReadonlyArray<Drawing>;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly label?: string;
  readonly preserveAspectRatio?: JSX.SVGPreserveAspectRatio;
  // For art that moves, and the point it turns around.
  readonly class?: string;
  readonly origin?: string;
};

// Puts the drawings' own coordinate (0, 0) at (x, y), `scale` times as large.
export function at(drawings: ReadonlyArray<Drawing>, x: number, y: number, scale = 1): Layer {
  const left = Math.min(...drawings.map(({ box }) => box[0]));
  const top = Math.min(...drawings.map(({ box }) => box[1]));
  const right = Math.max(...drawings.map(({ box }) => box[0] + box[2]));
  const bottom = Math.max(...drawings.map(({ box }) => box[1] + box[3]));
  return {
    drawings,
    left: x + left * scale,
    top: y + top * scale,
    width: (right - left) * scale,
    height: (bottom - top) * scale,
  };
}

// Fills a rectangle of the view, as a screen stretches or crops a background.
export const fill = (
  drawings: ReadonlyArray<Drawing>,
  [left, top, width, height]: readonly [number, number, number, number],
  preserveAspectRatio: JSX.SVGPreserveAspectRatio,
): Layer => ({ drawings, left, top, width, height, preserveAspectRatio });

export function Layers(props: { layers: ReadonlyArray<Layer> }) {
  return (
    <For each={props.layers} keyed={false}>
      {(layer) => (
        <Art
          drawings={layer().drawings}
          label={layer().label}
          class={layer().class}
          preserveAspectRatio={layer().preserveAspectRatio}
          style={{
            position: "absolute",
            left: `${layer().left}px`,
            top: `${layer().top}px`,
            width: `${layer().width}px`,
            height: `${layer().height}px`,
            "transform-origin": layer().origin,
          }}
        />
      )}
    </For>
  );
}
