// The map of World 1 in the look of the village: a still picture, the dots of the road, and the child.
import { For } from "solid-js";
import type { Player } from "../save/check";
import bimo from "./bimo.webp";
import bimoWalk from "./bimo-walk.webp";
import { DOTS, roadAt } from "./road";
import tala from "./tala.webp";
import talaWalk from "./tala-walk.webp";
import type { createWalk } from "./walk";
// Made by design/3d/warung-look-3/scripts/map.py, as the children.
import picture from "./warung.webp";

const CHILD = { bimo: [bimo, bimoWalk], tala: [tala, talaWalk] } as const;
// One picture of a child, and where their feet are in it.
const [WIDTH, HEIGHT, FEET] = [76, 112, 0.945];

type Place = { art: readonly [left: number, top: number, width: number, height: number] };
type Walk = ReturnType<typeof createWalk>;

// Asked for before the map is, after everything the title needs.
export function preloadMap() {
  Object.assign(new Image(), { fetchPriority: "low", src: picture });
}

export function loadWalk(player: Player) {
  const image = new Image();
  image.src = CHILD[player][1];
  return image.decode();
}

export function VillageRoad(props: { place: Place; walk: Walk }) {
  const box = () => {
    const [left, top, width, height] = props.place.art;
    return { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` };
  };
  return (
    <div class="map-village" style={box()}>
      <img src={picture} alt="" />
      <svg viewBox="0 0 844 390" aria-hidden="true">
        <For each={DOTS}>
          {(distance) => {
            const { x, y } = roadAt(distance);
            return (
              <ellipse
                class={{ "map-dot": true, "map-dot-walked": distance < props.walk.far() }}
                cx={x}
                cy={y}
                rx="5.2"
                ry="3.3"
              />
            );
          }}
        </For>
      </svg>
    </div>
  );
}

export function VillageChild(props: { player: Player; place: Place; walk: Walk }) {
  const spot = () => {
    const [left, top, width] = props.place.art;
    const { x, y, scale, slope } = roadAt(props.walk.far());
    const unit = width / 844;
    return { left: left + x * unit, top: top + y * unit, size: scale * 0.95 * unit, slope };
  };
  // The rows of the pictures: up the road, along it and down it.
  const row = () => {
    if (Math.abs(spot().slope) < 0.35) {
      return 1;
    }
    return spot().slope < 0 ? 0 : 2;
  };
  const art = () => {
    const [standing, walking] = CHILD[props.player];
    const picture = props.walk.picture();
    return picture === undefined
      ? { "background-image": `url("${standing}")` }
      : {
          "background-image": `url("${walking}")`,
          "background-size": "1000% 300%",
          "background-position": `${-picture * WIDTH}px ${-row() * HEIGHT}px`,
        };
  };
  return (
    <div
      class="map-kid"
      style={{
        width: `${WIDTH}px`,
        height: `${HEIGHT}px`,
        transform: `translate(${spot().left}px, ${spot().top}px) scale(${spot().size}) translate(-50%, ${-FEET * 100}%)`,
      }}
    >
      <div class={{ "map-kid-art": true, "lm-breathe": props.walk.arrived() }} style={art()} />
    </div>
  );
}
