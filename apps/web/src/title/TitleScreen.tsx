// The first screen, as TitleScreen of the mockup.
import { logo } from "@laris/art/logo";
import { createUniqueId, onSettled, Show } from "solid-js";
import { mark } from "../account/mark";
import { openAccount } from "../account/open";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import type { Player } from "../save/check";
import { SettingsButton } from "../settings/SettingsButton";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { ScaledScreen } from "../ui/ScaledScreen";
import { TitleVillage } from "./TitleVillage";
import "./title.css";

export function TitleScreen(props: { child: Player; onPlay: () => void }) {
  const press = tapGuard();
  const nameId = createUniqueId();
  const subtitleId = createUniqueId();
  let title!: HTMLElement;

  onSettled(() => title.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const wide = () => screen().wide;
        const lift = () => screen().lift;
        return (
          <section
            class="title"
            tabindex="-1"
            aria-labelledby={nameId}
            aria-describedby={subtitleId}
            ref={(element) => (title = element)}
          >
            <div class="title-scene" style={{ "--scale": screen().scale }}>
              {/* A save from an account may change the child while the title shows. */}
              <Show when={props.child} keyed>
                {(child: Player) => <TitleVillage child={child} screen={screen()} />}
              </Show>
            </div>
            <div
              class={["title-stage", { "title-wide": wide() }]}
              style={{
                left: `${screen().stageLeft}px`,
                bottom: `${lift()}px`,
                width: `${screen().base.width}px`,
                height: `${screen().base.height}px`,
              }}
            >
              <div class="title-sign">
                <h1 id={nameId}>
                  <Art
                    drawings={[logo]}
                    label={m.game_name()}
                    style={{ width: "100%", height: "calc(var(--logo) * 236 / 460)" }}
                  />
                </h1>
                <p id={subtitleId} class="title-subtitle">
                  {m.title_subtitle()}
                </p>
              </div>
              <div class="title-play">
                <Button big onClick={press(() => props.onPlay())}>
                  {m.play()}
                </Button>
                {/* From what the device knows at once. Under Main, which never moves for it. */}
                <Show when={!mark.marked()}>
                  <button
                    type="button"
                    class="lm lm-quiet title-signin"
                    aria-haspopup="dialog"
                    onClick={press(openAccount)}
                  >
                    <span>{m.title_sign_in()}</span>
                  </button>
                </Show>
              </div>
            </div>
            <SettingsButton scale={screen().scale} />
            {/* A link is 48px high at real size, also on a screen drawn smaller than designed. */}
            <nav
              class="title-legal"
              aria-label={m.account_parents()}
              style={{ "--tap": `${48 / Math.min(1, screen().scale)}px` }}
            >
              <a class="lm" href="/ketentuan">
                {m.title_terms()}
              </a>
              <a class="lm" href="/privasi">
                {m.settings_privacy()}
              </a>
            </nav>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
