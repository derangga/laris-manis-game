// The badge of a world, as BadgeScreen of the mockup: two customers and Nenek cheer.
import { badge } from "@laris/art/badge";
import { confetti } from "@laris/art/cheer";
import { createUniqueId, onSettled, untrack } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { SavingsJar } from "../result/SavingsJar";
import { play } from "../sound/sound";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { ScaledScreen } from "../ui/ScaledScreen";
import { VillagePicture } from "../ui/VillagePicture";
import type { WorldSet } from "../world/set";
// The jar's count, the confetti and the stage are those of the results.
import "../result/result.css";
import "./badge.css";
// Made by design/3d/warung-look-3/scripts/story.py.
import large from "./warung-large.webp";
import picture from "./warung.webp";

const TOP = "xMidYMin slice";
const WARUNG = {
  art: badge,
  title: m.badge_title,
  village: { picture, large, name: "badge" },
} as const;

export function BadgeScreen(props: { set: WorldSet | undefined; onDone: () => void }) {
  const set = untrack(() => props.set);
  const won = set?.badge ?? WARUNG;
  const titleId = createUniqueId();
  const lineId = createUniqueId();
  const press = tapGuard();
  let board!: HTMLElement;

  onSettled(() => {
    // A screen reader hears what was earned, and Tab goes on to the button.
    board.focus({ preventScroll: true });
    if (!document.hidden) {
      play("badge");
    }
  });

  return (
    <ScaledScreen>
      {(screen) => {
        const wide = () => screen().wide;
        const badgeWidth = () => (wide() ? 164 : 140);
        return (
          <>
            {/* Everyone who cheers is in it. */}
            <VillagePicture {...won.village} screen={screen()} />
            <Art drawings={[confetti]} class="result-confetti" preserveAspectRatio={TOP} />
            <div
              class="result-stage"
              style={{
                left: `${screen().stageLeft}px`,
                bottom: `${screen().lift}px`,
                width: `${screen().base.width}px`,
                height: `${screen().base.height}px`,
              }}
            >
              <div
                class="lm-abs lm-star-in"
                style={{
                  left: `${(screen().base.width - badgeWidth()) / 2}px`,
                  top: "42px",
                  width: `${badgeWidth()}px`,
                  height: `${badgeWidth()}px`,
                }}
              >
                <Art
                  drawings={[won.art]}
                  style={{ width: `${badgeWidth()}px`, height: `${badgeWidth()}px` }}
                />
              </div>
              <div class="badge-row" style={{ top: `${wide() ? 206 : 186}px` }}>
                <section
                  class="badge-board"
                  tabindex="-1"
                  aria-labelledby={titleId}
                  aria-describedby={lineId}
                  ref={(element) => (board = element)}
                >
                  <h1 id={titleId} style={{ "font-size": `${wide() ? 32 : 27}px` }}>
                    {won.title()}
                  </h1>
                  <p id={lineId}>{m.badge_line()}</p>
                </section>
              </div>
              <div class="lm-abs" style={{ left: `${wide() ? 90 : 44}px`, bottom: "16px" }}>
                <SavingsJar stars={12} width={76} {...(set && { color: set.color })} />
              </div>
              <div class="badge-row" style={{ bottom: `${wide() ? 18 : 14}px` }}>
                <Button onClick={press(() => props.onDone())}>{m.next()}</Button>
              </div>
            </div>
          </>
        );
      }}
    </ScaledScreen>
  );
}
