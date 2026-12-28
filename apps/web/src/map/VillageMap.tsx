// A map in the look of the village: a still picture, the dots of the road, and the child.
import { For, onSettled } from "solid-js";
import type { Player } from "../save/check";
import { asked2d } from "../shift/view";
import { screenFor } from "../ui/screen";
import type { Screen } from "../ui/screen";
import { preloadSharp, sharpOn, smallOnly } from "../ui/sharp";
import bimo from "./bimo.webp";
import type { Strips, VillageMapArt, VillageRoadWay } from "./road";
import tala from "./tala.webp";
import { blockOf } from "./walk";
import type { createWalk } from "./walk";
// Made by design/3d/warung-look-3/scripts/map.py, as the children.
import warungLarge from "./warung-large.webp";
import warung from "./warung.webp";

const CHILD = { bimo, tala } as const;
// One picture of a child, and where their feet are in it.
const [WIDTH, HEIGHT, FEET] = [76, 112, 0.945];

type Place = { art: readonly [left: number, top: number, width: number, height: number] };
type Walk = ReturnType<typeof createWalk>;

// The 844 x 390 drawing covers the screen's width and stands on its bottom. A taller screen gets
// more sky (rules: Tablet), so the sides are never cut more than on a phone.
export const scaleOf = ({ view, base }: Screen) => Math.max(view.width / 844, base.height / 390);

const widthOn = (screen: Screen) => 844 * scaleOf(screen) * screen.scale;

// World 1's map is fetched before the child opens it, after everything the title needs. As wide as it
// will be in landscape, also while a tablet is held upright.
export const preloadMap = () =>
  preloadSharp(
    { picture: warung, large: warungLarge },
    widthOn(
      screenFor(
        Math.max(window.innerWidth, window.innerHeight),
        Math.min(window.innerWidth, window.innerHeight),
      ),
    ),
  );

export async function loadWalk(strips: Strips, player: Player) {
  await Promise.all(
    Object.values(strips).map((strip) => {
      const image = new Image();
      image.src = strip.src[player];
      return image.decode();
    }),
  );
}

export function VillageRoad(props: {
  map: VillageMapArt;
  road: VillageRoadWay;
  place: Place;
  screen: Screen;
  walk: Walk;
}) {
  const box = () => {
    const [left, top, width, height] = props.place.art;
    return { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` };
  };
  let moving = false;
  let gone = false;
  let stop: (() => void) | undefined;
  // Once the map is on the screen. Not for `?look=2d`, where World 5 is still in the village.
  const move = (picture: HTMLImageElement) => {
    if (moving || asked2d || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    moving = true;
    void props.map.life?.().then(
      (life) => {
        if (!gone) {
          stop = life.default(picture);
        }
      },
      () => {},
    );
  };
  onSettled(() => () => {
    gone = true;
    stop?.();
  });
  const sharp = () => sharpOn(props.map, widthOn(props.screen));
  return (
    <div class="map-village" style={box()}>
      <img
        sizes={sharp().sizes}
        srcset={sharp().srcset}
        src={props.map.picture}
        alt=""
        style={{ background: props.map.blank }}
        onLoad={(event) => move(event.currentTarget)}
        onError={smallOnly}
      />
      <svg viewBox="0 0 844 390" aria-hidden="true">
        <For each={props.road.dots}>
          {(distance) => {
            const { x, y } = props.road.at(distance);
            return (
              <ellipse
                class={{ "map-dot": true, "map-dot-walked": distance < props.walk.dots() }}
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
  strip: Strips;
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
  const art = () => {
    const walk = props.walk.walking();
    if (!walk) {
      return { "background-image": `url("${CHILD[props.player]}")` };
    }
    const { gait, picture, back } = walk;
    const { src, columns, pictures } = props.strip[gait];
    const rows = pictures / columns;
    const row = blockOf(spot().slope, back) * rows + Math.floor(picture / columns);
    return {
      "background-image": `url("${src[props.player]}")`,
      "background-size": `${columns * 100}% ${rows * 600}%`,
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
