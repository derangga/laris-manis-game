// Choosing Bimo or Tala, as ChoosePlayerScreen of the mockup.
import { createSignal, createUniqueId, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import type { Player } from "../save/check";
import { BackButton } from "../ui/BackButton";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { Layers } from "../ui/layers";
import { NAMES } from "../ui/names";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import { shop } from "../ui/shop";
import { PlayerCard } from "./PlayerCard";
import "./title.css";

export function ChoosePlayerScreen(props: {
  // The child to show first. Null on the first visit, so nobody is chosen for them.
  player: Player | null;
  onChoose: (player: Player) => void;
  // Back to the map, keeping the old child.
  onBack?: () => void;
  // The opening again, offered with the way back.
  onStory?: () => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();
  const [chosen, setChosen] = createSignal(() => props.player);
  let choice!: HTMLElement;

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
        const behind = () => (wide() ? 106 : 98);
        return (
          <section
            class="title"
            tabindex="-1"
            aria-labelledby={titleId}
            ref={(element) => (choice = element)}
          >
            <Layers
              layers={shop(screen().view.width, screen().view.height, behind() + lift(), false)}
            />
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
                  />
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
                <QuietButton onClick={press(() => props.onStory?.())}>{m.story()}</QuietButton>
              </div>
            </Show>
            <Show when={props.onBack}>
              <BackButton label={m.back_to_map()} onClick={press(() => props.onBack?.())} />
            </Show>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
