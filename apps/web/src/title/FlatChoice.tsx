// The choice of a child in 2D, for `?look=2d`. In its own file, so that nobody else downloads it.
import { bimo, tala } from "@laris/art/cousin-poses";
import { Show } from "solid-js";
import type { Player } from "../save/check";
import { at, Layers } from "../ui/layers";
import type { Layer } from "../ui/layers";
import type { Screen } from "../ui/screen";
import { shop } from "../ui/shop";
import { eyeLayer } from "./eyes";

const HILLS = [
  "M0 128C40 104 84 112 116 126C150 106 184 108 210 122V186H0Z",
  "M0 156C50 138 90 142 130 154C164 142 190 144 210 152V186H0Z",
] as const;

// The child, `width` wide. The chosen one cheers, with arms behind the body and in front of it.
function childLayers(who: Player, chosen: boolean, width: number): Array<Layer> {
  const parts = who === "bimo" ? bimo : tala;
  const behind = who === "bimo" ? [bimo.cheerLeft, bimo.cheerRight] : [tala.cheerRight];
  const face = [parts.cover, chosen ? parts.happy : parts.calm];
  const scale = width / 160;
  return [
    ...(chosen ? [at(behind, 0, 0, scale)] : []),
    { ...at([parts.body], 0, 0, scale), class: "lm-breathe" },
    { ...eyeLayer(parts.eyes, 0, 0, scale), class: "blink eyes-breathe" },
    { ...at(who === "bimo" ? face : [...face, tala.pencil], 0, 0, scale), class: "lm-breathe" },
    ...(chosen && who === "tala" ? [at([tala.cheerHold], 0, 0, scale)] : []),
  ];
}

export function FlatShop(props: { screen: Screen }) {
  const behind = () => (props.screen.wide ? 106 : 98) + props.screen.lift;
  return (
    <Layers layers={shop(props.screen.view.width, props.screen.view.height, behind(), false)} />
  );
}

export function FlatKid(props: { who: Player; chosen: boolean; wide: boolean }) {
  const width = () => (props.wide ? 214 : 186);
  const kid = () => (props.wide ? 142 : 124);
  return (
    <>
      <span class="lm-player-back">
        <svg
          class="choose-hills"
          viewBox="0 0 210 186"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          <path d={HILLS[0]} fill={props.chosen ? "var(--hill-near)" : "var(--hill-far)"} />
          <path d={HILLS[1]} fill={props.chosen ? "var(--field)" : "var(--hill-near)"} />
        </svg>
      </span>
      <span
        class="choose-kid"
        style={{
          left: `${(width() - 6 - kid()) / 2}px`,
          width: `${kid()}px`,
          height: `${kid() * 1.25}px`,
        }}
      >
        {/* New layers when chosen, so the body and its eyes start moving together. */}
        <Show when={props.chosen ? "chosen" : "waiting"} keyed>
          <Layers layers={childLayers(props.who, props.chosen, kid())} />
        </Show>
      </span>
    </>
  );
}
