// A map in the look of the village: a still picture, the dots of the road, and the child.
import { For } from "solid-js";
import type { Player } from "../save/check";
import bimo from "./bimo.webp";
import type { Strip, VillageMapArt, VillageRoadWay } from "./road";
import tala from "./tala.webp";
import type { createWalk } from "./walk";
// Made by design/3d/warung-look-3/scripts/map.py, as the children.
import warung from "./warung.webp";

const CHILD = { bimo, tala } as const;
// One picture of a child, and where their feet are in it.
const [WIDTH, HEIGHT, FEET] = [76, 112, 0.945];

type Place = { art: readonly [left: number, top: number, width: number, height: number] };
type Walk = ReturnType<typeof createWalk>;

// World 1's map is fetched before the child opens it, after everything the title needs.
export function preloadMap() {
  Object.assign(new Image(), { fetchPriority: "low", src: warung });
}

export function loadWalk(strip: Strip, player: Player) {
  const image = new Image();
  image.src = strip.src[player];
  return image.decode();
}

export function VillageRoad(props: {
  map: VillageMapArt;
  road: VillageRoadWay;
  place: Place;
  walk: Walk;
}) {
  const box = () => {
    const [left, top, width, height] = props.place.art;
    return { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` };
  };
  return (
    <div class="map-village" style={box()}>
      <img src={props.map.picture} alt="" style={{ background: props.map.blank }} />
      <svg viewBox="0 0 844 390" aria-hidden="true">
        <For each={props.road.dots}>
          {(distance) => {
            const { x, y } = props.road.at(distance);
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

export function VillageChild(props: {
  player: Player;
  strip: Strip;
  road: VillageRoadWay;
  place: Place;
  walk: Walk;
}) {
  const spot = () => {
    const [left, top, width] = props.place.art;
    const { x, y, scale, slope } = props.road.at(props.walk.far());
    const unit = width / 844;
    return { left: left + x * unit, top: top + y * unit, size: scale * 0.95 * unit, slope };
  };
  // Of the strip: up the road, along it and down it.
  const direction = () => {
    if (Math.abs(spot().slope) < 0.35) {
      return 1;
    }
    return spot().slope < 0 ? 0 : 2;
  };
  const art = () => {
    const picture = props.walk.picture();
    if (picture === undefined) {
      return { "background-image": `url("${CHILD[props.player]}")` };
    }
    const { src, columns, pictures } = props.strip;
    const rows = pictures / columns;
    const row = direction() * rows + Math.floor(picture / columns);
    return {
      "background-image": `url("${src[props.player]}")`,
      "background-size": `${columns * 100}% ${rows * 300}%`,
      "background-position": `${-(picture % columns) * WIDTH}px ${-row * HEIGHT}px`,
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
