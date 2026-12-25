// World 1 as a road from the warung to the market, as MapScreen of the mockup.
import { star } from "@laris/art/stars";
import { gate, hasBadge, WORLD_1, worldStars } from "@laris/game/progress";
import type { Progress } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal, createUniqueId, For, onSettled, Show } from "solid-js";
import { Art } from "../art/Art";
import { everyStageOpen } from "../dev/panel/every-stage";
import { offer, offers } from "../dev/panel/hooks";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import type { Player } from "../save/check";
import { SettingsButton } from "../settings/SettingsButton";
import { BackButton } from "../ui/BackButton";
import { tapGuard } from "../ui/guard";
import { fill, Layers } from "../ui/layers";
import { ScaledScreen } from "../ui/ScaledScreen";
import type { Screen } from "../ui/screen";
import { StageSign } from "../ui/StageSign";
import { badgeLayer, BOX, childLayer, handLayer, scenery, SPOTS } from "./art";
import { MapGate } from "./MapGate";
import { MapStage } from "./MapStage";
import { PlayerButton } from "./PlayerButton";
import { StageCard } from "./StageCard";
import { stagesOf } from "./stages";
import type { MapStageId } from "./stages";
import "./map.css";

// The 844 x 390 drawing covers the screen's width and stands on its bottom. A taller screen gets
// more sky (rules: Tablet), so the sides are never cut more than on a phone.
function placing({ view, base }: Screen) {
  const scale = Math.max(view.width / 844, base.height / 390);
  const left = (view.width - 844 * scale) / 2;
  const top = view.height - 390 * scale;
  return {
    art: [left, top, 844 * scale, 390 * scale] as const,
    x: (x: number) => Math.round(left + x * scale),
    y: (y: number) => Math.round(top + y * scale),
  };
}

export function MapScreen(props: {
  progress: Progress;
  player: Player;
  onStart: (stage: StageId) => void;
  onPlayer: () => void;
  onTitle: () => void;
}) {
  // A double tap on Lanjut or Peta must not open a stage.
  const press = tapGuard();
  const [card, setCard] = createSignal<MapStageId>();
  const map = () =>
    import.meta.env.DEV && offers().allOpen
      ? everyStageOpen(props.progress)
      : stagesOf(props.progress, WORLD_1);
  if (import.meta.env.DEV) {
    onSettled(() => offer({ mapShown: true }));
  }
  const stars = () => worldStars(props.progress, WORLD_1);
  const nameId = createUniqueId();
  let world!: HTMLElement;

  // A screen reader hears where it is, and Tab goes on to the buttons.
  onSettled(() => world.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const place = () => placing(screen());
        // The top left corner of a stage's box.
        const corner = (index: number) => {
          const [x, y] = present(SPOTS[index], "stage spot");
          return { left: place().x(x) + BOX.left, top: place().y(y) + BOX.top };
        };
        const child = () => {
          const { left, top } = corner(map().current);
          return childLayer(props.player, left, top);
        };
        return (
          <section
            class="map"
            tabindex="-1"
            aria-labelledby={nameId}
            ref={(element) => (world = element)}
          >
            <Layers layers={[fill(scenery(map().current), place().art, "none")]} />
            <Show when={hasBadge(props.progress, WORLD_1)}>
              <Layers
                layers={[{ ...badgeLayer(place().x(142), place().y(96)), label: m.badge_label() }]}
              />
            </Show>
            <BackButton label={m.back_to_title()} onClick={press(() => props.onTitle())} />
            <h1 id={nameId} class="map-sign">
              <StageSign>{m.map_world()}</StageSign>
            </h1>
            <div
              class="lm lm-pill map-stars"
              role="img"
              aria-label={m.map_stars({ stars: stars() })}
            >
              <Art drawings={[star(25)]} style={{ width: "25px", height: "25px" }} />
              <span>{stars()}/12</span>
            </div>
            <PlayerButton player={props.player} onClick={press(() => props.onPlayer())} />
            <SettingsButton scale={screen().scale} />
            <For each={map().stages} keyed={false}>
              {(spot, index) => (
                <MapStage
                  {...spot()}
                  {...corner(index)}
                  onTap={press(() => setCard(spot().stage))}
                />
              )}
            </For>
            <MapGate state={gate(props.progress, WORLD_1)} place={place()} wide={screen().wide} />
            <div class="map-over">
              <Layers layers={[child()]} />
              <Show when={present(map().stages[map().current], "current stage").state === "next"}>
                <Layers
                  layers={[handLayer(corner(map().current).left, corner(map().current).top)]}
                />
              </Show>
            </div>
            <Show when={card()} keyed>
              {(stage: MapStageId) => (
                <StageCard
                  stage={stage}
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
