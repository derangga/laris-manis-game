// The first screen, as TitleScreen of the mockup.
import type { Drawing } from "@laris/art/format";
import { soySauce, egg } from "@laris/art/goods";
import { logo } from "@laris/art/logo";
import { nenek } from "@laris/art/nenek";
import { createUniqueId, onSettled } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { SettingsButton } from "../settings/SettingsButton";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import { Oyen } from "../ui/Oyen";
import { ScaledScreen } from "../ui/ScaledScreen";
import { shop } from "../ui/shop";
import "./title.css";

// One thing for sale, `width` wide, on its shadow.
function Goods(props: { drawing: Drawing; width: number }) {
  return (
    <div
      class="lm-shadowed"
      style={{ width: `${props.width}px`, height: `${(props.width * 80) / 78}px` }}
    >
      <span class="lm-pool title-pool" />
      <Art drawings={[props.drawing]} />
    </div>
  );
}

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
        const behind = () => (wide() ? 106 : 98);
        const nenekWidth = () => (wide() ? 178 : 142);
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
              <div
                class="title-nenek"
                style={{
                  left: `${wide() ? 556 : 432}px`,
                  bottom: `${behind()}px`,
                  width: `${nenekWidth()}px`,
                  height: `${nenekWidth() * 1.3}px`,
                }}
              >
                <div class="lm-breathe title-breathe">
                  <Layers layers={[at([nenek], 0, 0, nenekWidth() / 100)]} />
                </div>
              </div>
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
                class="title-goods"
                style={{ left: `${wide() ? 500 : 384}px`, bottom: `${wide() ? 40 : 38}px` }}
              >
                <Goods drawing={soySauce} width={wide() ? 60 : 48} />
                <Goods drawing={egg} width={wide() ? 60 : 48} />
              </div>
              <div
                class="lm-abs"
                style={{ right: `${wide() ? 44 : 18}px`, bottom: `${wide() ? 34 : 32}px` }}
              >
                <Oyen width={wide() ? 126 : 104} />
              </div>
              <div
                class="title-play"
                style={{ left: `${logoLeft()}px`, width: `${logoWidth()}px` }}
              >
                <Button big onClick={press(() => props.onPlay())}>
                  {m.play()}
                </Button>
              </div>
            </div>
            <SettingsButton scale={screen().scale} />
          </section>
        );
      }}
    </ScaledScreen>
  );
}
