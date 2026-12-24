// World 1 as a road from the warung to the market, as MapScreen of the mockup.
import { iconLock } from "@laris/art/screen-icons";
import { star } from "@laris/art/stars";
import { worldStars, type Progress } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal, createUniqueId, For, onSettled, Show } from "solid-js";
import { Art } from "../art/Art";
import { everyStageOpen } from "../dev/panel/every-stage";
import { offer, offers } from "../dev/panel/hooks";
import { m } from "../paraglide/messages.js";
import type { Player } from "../save/check";
import { SettingsButton } from "../settings/SettingsButton";
import { BackButton } from "../ui/BackButton";
import { tapGuard } from "../ui/guard";
import { fill, Layers } from "../ui/layers";
import { ScaledScreen } from "../ui/ScaledScreen";
import type { Screen } from "../ui/screen";
import { StageSign } from "../ui/StageSign";
import { BOX, childLayer, handLayer, scenery, SPOTS } from "./art";
import { MapStage } from "./MapStage";
import { PlayerButton } from "./PlayerButton";
import { StageCard } from "./StageCard";
import { stagesOf } from "./stages";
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

// The lock is ink, and the gate's sign is dark.
const PALE_LOCK = {
  ...iconLock,
  paths: iconLock.paths.map((path) => ({
    ...path,
    ...(path.fill && { fill: "paper" as const }),
    ...(path.stroke && { stroke: { ...path.stroke, color: "paper" as const } }),
  })),
};

export function MapScreen(props: {
  progress: Progress;
  player: Player;
  onStart: (stage: StageId) => void;
  onPlayer: () => void;
  onTitle: () => void;
}) {
  // A double tap on Lanjut or Peta must not open a stage.
  const press = tapGuard();
  const [card, setCard] = createSignal<StageId>();
  const map = () =>
    import.meta.env.DEV && offers().allOpen
      ? everyStageOpen(props.progress)
      : stagesOf(props.progress);
  if (import.meta.env.DEV) onSettled(() => offer({ mapShown: true }));
  const stars = () => worldStars(props.progress);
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
          const [x, y] = SPOTS[index]!;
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
            {/* #31 opens it. */}
            <div
              class="map-gate"
              style={{ left: `${place().x(692) - 58}px`, top: `${place().y(70)}px` }}
              role="img"
              aria-label={m.gate_market_label()}
            >
              <div class="lm-gate-locked">
                <Art drawings={[PALE_LOCK]} style={{ width: "18px", height: "18px" }} />
                <span>{m.gate_market()}</span>
              </div>
              <div class="lm-gate-note lm-gate-stars">
                <Art drawings={[star(22)]} style={{ width: "22px", height: "22px" }} />
                <span>6</span>
              </div>
            </div>
            <div class="map-over">
              <Layers layers={[child()]} />
              <Show when={map().stages[map().current]!.state === "next"}>
                <Layers
                  layers={[handLayer(corner(map().current).left, corner(map().current).top)]}
                />
              </Show>
            </div>
            <Show when={card()} keyed>
              {(stage: StageId) => (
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
