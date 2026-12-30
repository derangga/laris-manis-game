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
// One picture of a child, and where the ground between their shoes is in it (kid_camera() in mapkit.py).
const [WIDTH, HEIGHT, FEET] = [76, 112, 0.893];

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

type Child = {
  player: Player;
  strip: Strips;
  road: VillageRoadWay;
  place: Place;
  walk: Walk;
};

// Where the feet of the child are, and how large the child is there.
function spotOf({ place, road, walk }: Child) {
  const [left, top, width] = place.art;
  const { x, y, scale, slope } = road.at(walk.far());
  const unit = width / 844;
  return { left: left + x * unit, top: top + y * unit, size: scale * 0.95 * unit, slope };
}

function boxOf(child: Child) {
  const { left, top, size } = spotOf(child);
  return {
    width: `${WIDTH}px`,
    height: `${HEIGHT}px`,
    transform: `translate(${left}px, ${top}px) scale(${size}) translate(-50%, ${-FEET * 100}%)`,
  };
}

function artOf(child: Child) {
  const walk = child.walk.walking();
  if (!walk) {
    return { "background-image": `url("${CHILD[child.player]}")` };
  }
  const { gait, picture, back } = walk;
  const { src, columns, pictures } = child.strip[gait];
  const rows = pictures / columns;
  const row = blockOf(spotOf(child).slope, back) * rows + Math.floor(picture / columns);
  return {
    "background-image": `url("${src[child.player]}")`,
    "background-size": `${columns * 100}% ${rows * 600}%`,
    "background-position": `${-(picture % columns) * WIDTH}px ${-row * HEIGHT}px`,
  };
}

/** Their shadow on the ground: the same picture, lying down. It goes under the buttons. */
export function VillageShade(props: Child) {
  return (
    <div class="map-kid-ground" style={boxOf(props)} aria-hidden="true">
      <div class="map-kid-shade" style={artOf(props)} />
    </div>
  );
}

const PUFFS = 12;

// The smoke of a volcano: puffs on one path, each a part of the way behind the one before.
function Smoke(props: { from: readonly [x: number, y: number]; unit: number }) {
  return (
    <div
      class="map-smoke"
      aria-hidden="true"
      style={{
        left: `${props.from[0] * props.unit}px`,
        top: `${props.from[1] * props.unit}px`,
        "--unit": `${props.unit}px`,
      }}
    >
      <For each={Array.from({ length: PUFFS }, (_, i) => i)}>
        {(i) => (
          // The second one makes every puff a little larger or smaller, and wider or narrower of path.
          <i style={{ "--part": `${i / PUFFS}`, "--own": `${Math.sin(i * 2.4)}` }} />
        )}
      </For>
    </div>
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
      {props.map.smoke && <Smoke from={props.map.smoke} unit={props.place.art[2] / 844} />}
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

export function VillageChild(props: Child) {
  return (
    <div class="map-kid" style={boxOf(props)}>
      <div
        class={{ "map-kid-art": true, "lm-breathe": props.walk.arrived() }}
        style={artOf(props)}
      />
    </div>
  );
}
