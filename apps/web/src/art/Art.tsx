import type { Drawing } from "@laris/art/format";
import { toTile } from "@laris/art/tile";
import type { JSX } from "@solidjs/web";
import { createUniqueId, For } from "solid-js";

type Path = ReturnType<typeof toTile>["paths"][number];
type Box = Drawing["box"];
type Gradient = Exclude<Path["fill"], string | undefined>;

const isGradient = (fill: Path["fill"]): fill is Gradient => typeof fill === "object";

// The smallest box that holds all of them.
function union(drawings: ReadonlyArray<Drawing>): Box {
  const left = Math.min(...drawings.map(({ box }) => box[0]));
  const top = Math.min(...drawings.map(({ box }) => box[1]));
  const right = Math.max(...drawings.map(({ box }) => box[0] + box[2]));
  const bottom = Math.max(...drawings.map(({ box }) => box[1] + box[3]));
  return [left, top, right - left, bottom - top];
}

function Paint(props: { id: string; fill: Gradient }) {
  const stops = () => (
    <For each={props.fill.stops}>
      {([offset, color]) => <stop offset={offset} stop-color={color} />}
    </For>
  );
  const fill = props.fill;
  return fill.kind === "linear" ? (
    <linearGradient
      id={props.id}
      gradientUnits="userSpaceOnUse"
      x1={fill.from[0]}
      y1={fill.from[1]}
      x2={fill.to[0]}
      y2={fill.to[1]}
    >
      {stops()}
    </linearGradient>
  ) : (
    <radialGradient
      id={props.id}
      gradientUnits="userSpaceOnUse"
      cx="0"
      cy="0"
      r="1"
      // A circle stretched to the ellipse.
      gradientTransform={`translate(${fill.center.join(" ")}) scale(${fill.radius.join(" ")})`}
    >
      {stops()}
    </radialGradient>
  );
}

function TilePath(props: { path: Path }) {
  const id = createUniqueId();
  const { d, fill, stroke } = props.path;
  const gradient = isGradient(fill);
  return (
    <>
      {gradient && <Paint id={`${id}-fill`} fill={fill} />}
      <path
        d={d}
        fill={gradient ? `url(#${id}-fill)` : (fill ?? "none")}
        opacity={props.path.opacity}
        stroke={stroke?.color}
        stroke-width={stroke?.width}
        stroke-linecap={stroke?.cap}
        stroke-linejoin={stroke?.join}
        stroke-dasharray={stroke?.dash?.join(" ")}
      />
    </>
  );
}

function Layer(props: { drawing: Drawing }) {
  return <For each={toTile(props.drawing).paths}>{(path) => <TilePath path={path} />}</For>;
}

// Drawings in one inline SVG, the first at the back. Its view is the box around them, and shapes may
// reach outside it. Without a CSS size it is as large as its drawing units.
export function Art(props: {
  drawings: ReadonlyArray<Drawing>;
  /** Spoken. Without it the art is decoration. */
  label?: string;
  class?: string;
  style?: JSX.CSSProperties;
  preserveAspectRatio?: JSX.SVGPreserveAspectRatio;
}) {
  const box = () => union(props.drawings);
  return (
    <svg
      viewBox={box().join(" ")}
      width={box()[2]}
      overflow="visible"
      class={props.class}
      style={props.style}
      preserveAspectRatio={props.preserveAspectRatio}
      role={props.label ? "img" : undefined}
      aria-label={props.label}
      aria-hidden={props.label ? undefined : "true"}
    >
      {/* By drawing, so that a change of one leaves the paths of the others. */}
      <For each={props.drawings}>{(drawing) => <Layer drawing={drawing} />}</For>
    </svg>
  );
}
