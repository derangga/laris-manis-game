// The first screen, as TitleScreen of the mockup.
import { logo } from "@laris/art/logo";
import { createUniqueId, onSettled, Show } from "solid-js";
import { mark } from "../account/mark";
import { openAccount } from "../account/open";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { SettingsButton } from "../settings/SettingsButton";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { ScaledScreen } from "../ui/ScaledScreen";
import { TitleVillage } from "./TitleVillage";
import "./title.css";

export function TitleScreen(props: { onPlay: () => void }) {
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
        const logoWidth = () => (wide() ? 400 : 336);
        const logoLeft = () => (wide() ? 74 : 40);
        // What a taller screen adds above the 390 or 360 the logo hangs in.
        const sky = () => screen().view.height - screen().base.height - lift();
        return (
          <section
            class="title"
            tabindex="-1"
            aria-labelledby={nameId}
            aria-describedby={subtitleId}
            ref={(element) => (title = element)}
          >
            <TitleVillage screen={screen()} />
            <div
              class="title-stage"
              style={{
                left: `${screen().stageLeft}px`,
                bottom: `${lift()}px`,
                width: `${screen().base.width}px`,
                height: `${screen().base.height}px`,
              }}
            >
              <div
                class="title-logo lm-swing"
                style={{
                  left: `${logoLeft()}px`,
                  top: `${wide() ? 34 : 32}px`,
                  width: `${logoWidth()}px`,
                }}
              >
                {/* The drawing's ropes, carried on to the top of a taller screen. */}
                {[76, 300].map((x) => (
                  <div
                    class="title-rope"
                    style={{
                      left: `${((x - 2.5) * logoWidth()) / 460}px`,
                      width: `${(5 * logoWidth()) / 460}px`,
                      top: `${-sky()}px`,
                      height: `${sky()}px`,
                    }}
                  />
                ))}
                <h1 id={nameId}>
                  <Art
                    drawings={[logo]}
                    label={m.game_name()}
                    style={{ width: "100%", height: `${(logoWidth() * 236) / 460}px` }}
                  />
                </h1>
                <p
                  id={subtitleId}
                  class="title-subtitle"
                  style={{ "font-size": `${wide() ? 20 : 17}px` }}
                >
                  {m.title_subtitle()}
                </p>
              </div>
              <div
                class="title-play"
                style={{ left: `${logoLeft()}px`, width: `${logoWidth()}px` }}
              >
                <div class="title-main">
                  {/* From what the device knows at once. Beside Main, which never moves for it. */}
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
                  <Button big onClick={press(() => props.onPlay())}>
                    {m.play()}
                  </Button>
                </div>
              </div>
            </div>
            <SettingsButton scale={screen().scale} />
            {/* A link is 48px high at real size, also on a screen drawn smaller than designed. */}
            <p class="title-legal" style={{ "--tap": `${48 / Math.min(1, screen().scale)}px` }}>
              {m.title_parents()}
              <a class="lm" href="/ketentuan">
                {m.title_terms()}
              </a>
              <span aria-hidden="true">·</span>
              <a class="lm" href="/privasi">
                {m.settings_privacy()}
              </a>
            </p>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
