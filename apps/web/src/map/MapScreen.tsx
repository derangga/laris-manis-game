// A world as a road from its shop to the gate of the next, as MapScreen of the mockup.
import { star } from "@laris/art/stars";
import { gate, hasBadge, newestWorld, openStages, WORLDS, worldStars } from "@laris/game/progress";
import type { Progress } from "@laris/game/progress";
import { isStageId } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { createSignal, createUniqueId, For, onSettled, Show, untrack } from "solid-js";
import { Art } from "../art/Art";
import { everyStageOpen } from "../dev/panel/every-stage";
import { offer, offers } from "../dev/panel/hooks";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import type { Player } from "../save/check";
import { SettingsButton } from "../settings/SettingsButton";
import { asked2d, fetchAhead, onlySolid } from "../shift/view";
import { BackButton } from "../ui/BackButton";
import { tapGuard } from "../ui/guard";
import { fill, Layers } from "../ui/layers";
import { ScaledScreen } from "../ui/ScaledScreen";
import type { Screen } from "../ui/screen";
import { StageSign } from "../ui/StageSign";
import type { CityName, Road, WorldMap } from "../world/set";
import { badgeLayer, BOX, handLayer, scenery } from "./art";
import { MapGate } from "./MapGate";
import { MapStage } from "./MapStage";
import { PlayerButton } from "./PlayerButton";
import { roadOf } from "./road";
import { StageCard } from "./StageCard";
import { stagesOf } from "./stages";
import { loadWalk, scaleOf, VillageChild, VillageRoad, VillageShade } from "./VillageMap";
import { createWalk } from "./walk";
import "./map.css";

function placing(screen: Screen) {
  const { view } = screen;
  const scale = scaleOf(screen);
  const left = (view.width - 844 * scale) / 2;
  const top = view.height - 390 * scale;
  return {
    art: [left, top, 844 * scale, 390 * scale] as const,
    x: (x: number) => Math.round(left + x * scale),
    y: (y: number) => Math.round(top + y * scale),
  };
}

export function MapScreen(props: {
  map: WorldMap;
  progress: Progress;
  player: Player;
  onStart: (stage: StageId) => void;
  // To the map of another world, named by one of its stages.
  onWorld: (stage: StageId) => void;
  onPlayer: () => void;
  onTitle: () => void;
  // Behind the gate of the last world.
  onHome: () => void;
}) {
  // A double tap on Lanjut or Peta must not open a stage.
  const press = tapGuard();
  const [card, setCard] = createSignal<StageId>();
  const world = () => props.map.world;
  const index = () => WORLDS.indexOf(world());
  const before = () => WORLDS[index() - 1];
  // A map never changes its world.
  const after = untrack(() => WORLDS[index() + 1]);
  const goTo = (other: typeof after) => other && props.onWorld(other.stages[0]);
  const map = () =>
    import.meta.env.DEV && offers().allOpen
      ? everyStageOpen(props.progress, world())
      : stagesOf(props.progress, world());
  if (import.meta.env.DEV) {
    onSettled(() => offer({ mapShown: true }));
  }
  const stars = () => worldStars(props.progress, world());
  const nameId = createUniqueId();
  let region!: HTMLElement;

  // A road in the look of the village has the child on it. A map never changes its world.
  const village = untrack(() =>
    asked2d && !onlySolid(props.map.world.stages[0]) ? undefined : props.map.village,
  );
  const way =
    village &&
    roadOf(
      village.way,
      untrack(() => props.map.spots),
      untrack(() => props.map.firstLeft),
    );
  // The models of the next world, once the child can go there and this map has all its pictures.
  // The last world has a model for each city, and asks for the newest one.
  const comeAhead = () =>
    untrack(() => {
      if (!after) {
        const newest = openStages(props.progress).findLast(isStageId);
        if (newest) {
          fetchAhead(newest);
        }
      } else if (newestWorld(props.progress) !== world()) {
        fetchAhead(after.stages[0]);
      }
    });
  // World 5 shows the village in `?look=2d` too, but without a walk.
  const still = asked2d || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const walk =
    village &&
    way &&
    createWalk(untrack(world), way, village.strip, {
      current: () => map().current,
      pictures: () => {
        const loaded = still
          ? Promise.resolve()
          : loadWalk(
              village.strip,
              untrack(() => props.player),
            );
        loaded.then(comeAhead, comeAhead);
        return loaded;
      },
      still,
    });
  const [flat, setFlat] = createSignal<Road>();
  // Only `?look=2d` downloads the drawings of such a road.
  if (asked2d) {
    void untrack(() => props.map.flatRoad)?.().then(
      ({ road }) => setFlat(road),
      () => {},
    );
  }
  const drawings = () => props.map.road ?? flat();

  // A screen reader hears where it is, and Tab goes on to the buttons.
  onSettled(() => region.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const place = () => placing(screen());
        // The top left corner of a stage's box.
        const corner = (index: number) => {
          const [x, y] = present(props.map.spots[index], "stage spot");
          return { left: place().x(x) + BOX.left, top: place().y(y) + BOX.top };
        };
        const child = (drawn: Road) => {
          const { left, top } = corner(map().current);
          const drop = map().current ? 0 : (props.map.firstDrop ?? 0);
          return drawn.child.layer(props.player, left, top + drop);
        };
        return (
          <section
            class="map"
            tabindex="-1"
            aria-labelledby={nameId}
            ref={(element) => (region = element)}
          >
            {village && way && walk && (
              <>
                <VillageRoad
                  map={village}
                  road={way}
                  place={place()}
                  screen={screen()}
                  walk={walk}
                />
                <VillageShade
                  player={props.player}
                  strip={village.strip}
                  road={way}
                  place={place()}
                  walk={walk}
                />
              </>
            )}
            <Show when={drawings()} keyed>
              {(drawn: Road) => (
                <Layers layers={[fill(scenery(map().current, drawn), place().art, "none")]} />
              )}
            </Show>
            <Show when={hasBadge(props.progress, world())}>
              <Layers
                layers={[
                  {
                    ...badgeLayer(
                      // Half the badge and a margin: a small phone cuts the shop of World 4 at the left edge.
                      Math.max(35, place().x(props.map.badge.spot?.[0] ?? 142)),
                      place().y(props.map.badge.spot?.[1] ?? 96),
                      props.map.badge.art,
                    ),
                    label: props.map.badge.label(),
                  },
                ]}
              />
            </Show>
            <BackButton
              label={props.map.back?.() ?? m.back_to_title()}
              onClick={press(() => {
                walk?.forget();
                return before() ? goTo(before()) : props.onTitle();
              })}
            />
            <h1 id={nameId} class="map-sign">
              <StageSign>{props.map.title()}</StageSign>
            </h1>
            <div
              class="lm lm-pill map-stars"
              role="img"
              aria-label={m.map_stars({ stars: stars() })}
            >
              <Art drawings={[star(25)]} style={{ width: "25px", height: "25px" }} />
              <span>{stars()}/12</span>
            </div>
            <PlayerButton
              player={props.player}
              village={village !== undefined}
              face={drawings()?.child.face(props.player)}
              onClick={press(() => {
                walk?.forget();
                props.onPlayer();
              })}
            />
            <SettingsButton scale={screen().scale} />
            <For each={map().stages} keyed={false}>
              {(spot, index) => (
                <>
                  <Show when={props.map.City} keyed>
                    {(City: CityName) => (
                      <City
                        name={props.map.cities?.[spot().stage]?.()}
                        x={place().x(present(props.map.spots[index], "stage spot")[0])}
                        y={place().y(present(props.map.spots[index], "stage spot")[1])}
                        gold={spot().gold}
                        next={spot().state === "next"}
                      />
                    )}
                  </Show>
                  <MapStage
                    {...spot()}
                    name={props.map.stageName(spot().stage)}
                    {...corner(index)}
                    onTap={press(() => {
                      const { stage } = spot();
                      const open = () => setCard(stage);
                      return walk ? walk.go(index, open) : open();
                    })}
                  />
                </>
              )}
            </For>
            <MapGate
              state={gate(props.progress, world())}
              gate={props.map.gate}
              boss={world().stages[3]}
              onNext={() => {
                if (!after) {
                  return props.onHome();
                }
                return walk ? walk.leave(after, () => goTo(after)) : goTo(after);
              }}
              place={place()}
              wide={screen().wide}
            />
            <div class="map-over">
              {village && way && walk ? (
                <VillageChild
                  player={props.player}
                  strip={village.strip}
                  road={way}
                  place={place()}
                  walk={walk}
                />
              ) : (
                <Show when={drawings()} keyed>
                  {(drawn: Road) => <Layers layers={[child(drawn)]} />}
                </Show>
              )}
              <Show
                when={
                  (walk?.arrived() ?? true) &&
                  present(map().stages[map().current], "current stage").state === "next"
                }
              >
                <Layers
                  layers={[handLayer(corner(map().current).left, corner(map().current).top)]}
                />
              </Show>
            </div>
            <Show when={card()} keyed>
              {(stage: StageId) => (
                <StageCard
                  stage={stage}
                  name={props.map.stageName(stage)}
                  about={present(props.map.about[stage], "the line of a stage")()}
                  best={props.progress[stage]}
                  scale={screen().scale}
                  onStart={() => props.onStart(stage)}
                  onClose={() => setCard(undefined)}
                />
              )}
            </Show>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
