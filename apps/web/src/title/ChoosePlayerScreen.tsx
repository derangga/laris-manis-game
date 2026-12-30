// Choosing Bimo or Tala, as ChoosePlayerScreen of the mockup.
import type { StageId } from "@laris/game/stages";
import { createSignal, createUniqueId, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { save } from "../save/app";
import type { Player } from "../save/check";
import { asked2d } from "../shift/view";
import { reached, tale } from "../story/list";
import type { Scene, Tale } from "../story/list";
import { StoryCard } from "../story/StoryCard";
import { BackButton } from "../ui/BackButton";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { NAMES } from "../ui/names";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import type * as Flat from "./FlatChoice";
import { PlayerCard } from "./PlayerCard";
import { preloadChoice, VillageKid, VillageShop } from "./VillageChoice";
import "./title.css";

// Asked for before the choice is, by a child who will see it.
export const preload = () => {
  if (!asked2d) {
    preloadChoice();
  }
};

export function ChoosePlayerScreen(props: {
  // The child to show first. Null on the first visit, so nobody is chosen for them.
  player: Player | null;
  onChoose: (player: Player) => void;
  // Back to the map, keeping the old child.
  onBack?: () => void;
  // A scene again, offered with the way back. `stage`: where in the game it is.
  onStory?: (load: () => Promise<Tale>, stage: StageId | undefined) => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();
  const [chosen, setChosen] = createSignal(() => props.player);
  let choice!: HTMLElement;
  const tell = (scene: Scene) => props.onStory?.(() => tale(scene), scene.at?.stage);
  // The scenes on the card, while it is up.
  const [listed, setListed] = createSignal<ReadonlyArray<Scene>>();
  const story = () => {
    const scenes = reached(save.latest());
    const [first] = scenes;
    // While only the opening is there, it plays at once.
    if (first && scenes.length === 1) {
      tell(first);
    } else {
      setListed(scenes);
    }
  };

  const [flat, setFlat] = createSignal<typeof Flat>();
  if (asked2d) {
    void import("./FlatChoice").then(setFlat, () => {});
  }

  const label = () => {
    const who = chosen();
    return who ? m.choose_named({ name: NAMES[who]() }) : m.choose();
  };

  onSettled(() => choice.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const wide = () => screen().wide;
        const lift = () => screen().lift;
        return (
          <section
            class="title"
            tabindex="-1"
            aria-labelledby={titleId}
            ref={(element) => (choice = element)}
          >
            {asked2d ? (
              <Show when={flat()} keyed>
                {({ FlatShop }: typeof Flat) => <FlatShop screen={screen()} />}
              </Show>
            ) : (
              <VillageShop screen={screen()} />
            )}
            <div
              class="title-stage"
              style={{
                left: `${screen().stageLeft}px`,
                bottom: `${lift()}px`,
                width: `${screen().base.width}px`,
                height: `${screen().base.height}px`,
              }}
            >
              <div class="choose-row" style={{ top: `${wide() ? 14 : 10}px` }}>
                <h1 id={titleId} class="lm-player-title">
                  {m.choose_title()}
                </h1>
              </div>
              <div
                class="choose-row"
                style={{ top: `${wide() ? 74 : 66}px`, gap: `${wide() ? 36 : 26}px` }}
                role="group"
                aria-labelledby={titleId}
              >
                {(["bimo", "tala"] as const).map((who) => (
                  <PlayerCard
                    who={who}
                    chosen={chosen() === who}
                    wide={wide()}
                    onTap={press(() => setChosen(who))}
                  >
                    {asked2d ? (
                      <Show when={flat()} keyed>
                        {({ FlatKid }: typeof Flat) => (
                          <FlatKid who={who} chosen={chosen() === who} wide={wide()} />
                        )}
                      </Show>
                    ) : (
                      <VillageKid who={who} chosen={chosen() === who} />
                    )}
                  </PlayerCard>
                ))}
              </div>
              <div class="choose-row choose-done" style={{ bottom: `${wide() ? 12 : 10}px` }}>
                <Button
                  disabled={!chosen()}
                  onClick={press(() => {
                    const who = chosen();
                    if (who) {
                      props.onChoose(who);
                    }
                  })}
                >
                  {label()}
                </Button>
              </div>
            </div>
            {/* After the choice on the screen, so Tab reaches the children first. */}
            <Show when={props.onStory}>
              <div class="choose-story" style={{ left: `${wide() ? 44 : 16}px` }}>
                <QuietButton onClick={press(story)}>{m.story()}</QuietButton>
              </div>
            </Show>
            <Show when={props.onBack}>
              <BackButton label={m.back_to_map()} onClick={press(() => props.onBack?.())} />
            </Show>
            <Show when={listed()} keyed>
              {(scenes: ReadonlyArray<Scene>) => (
                <StoryCard
                  scenes={scenes}
                  scale={screen().scale}
                  onPick={tell}
                  onClose={() => setListed(undefined)}
                />
              )}
            </Show>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
