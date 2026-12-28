// The badge of a world, as BadgeScreen of the mockup: two customers and Nenek cheer.
import { badge } from "@laris/art/badge";
import { confetti, nenekCheer } from "@laris/art/cheer";
import { eyes, faceHappy, regulars } from "@laris/art/regulars";
import type { Look } from "@laris/game/customer";
import { createUniqueId, onSettled, Show, untrack } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import { SavingsJar } from "../result/SavingsJar";
import { asked2d, onlySolid } from "../shift/view";
import { play } from "../sound/sound";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import { Oyen } from "../ui/Oyen";
import { ScaledScreen } from "../ui/ScaledScreen";
import { shop } from "../ui/shop";
import { VillagePicture } from "../ui/VillagePicture";
import type { Still } from "../ui/VillagePicture";
import type { WorldSet } from "../world/set";
// The jar's count, the confetti and the stage are those of the results.
import "../result/result.css";
import "./badge.css";
// Made by design/3d/warung-look-3/scripts/story.py.
import large from "./warung-large.webp";
import picture from "./warung.webp";

const TOP = "xMidYMin slice";
// Where the two who cheer stand on a small and on a wide phone.
const PLACES = [
  [-2, 20],
  [80, 134],
] as const;
const WARUNG = { art: badge, title: m.badge_title, people: ["ibu", "kid"] } as const;
const WARUNG_STILL: Still = { picture, large, name: "badge" };

// A customer without arms, `width` wide in their 160 x 200 frame.
const customer = (people: NonNullable<WorldSet["people"]>, who: Look, width: number) => {
  const { torso, head, cover } = present(people[who], "a customer of the badge");
  return at([torso, head, eyes, faceHappy, cover], 0, 0, width / 160);
};

// `set` is of the badge's world. Absent: World 1.
export function BadgeScreen(props: { set: WorldSet | undefined; onDone: () => void }) {
  const set = untrack(() => props.set);
  const won = set?.badge ?? WARUNG;
  // The screen as a picture, in which everyone who cheers is. Absent: it is drawn.
  const given = set?.badge ? set.badge.village : WARUNG_STILL;
  // A world that is only 3D has no drawn screen for `?look=2d`.
  const solidOnly = !!set?.map && onlySolid(set.map.world.stages[0]);
  const village = asked2d && !solidOnly ? undefined : given;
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
        // The top of the counter.
        const behind = () => (wide() ? 90 : 82);
        const peopleWidth = () => (wide() ? 128 : 94);
        const badgeWidth = () => (wide() ? 164 : 140);
        const nenekWidth = () => (wide() ? 142 : 104);
        return (
          <>
            {village ? (
              <VillagePicture {...village} screen={screen()} />
            ) : (
              <Layers
                layers={shop(
                  screen().view.width,
                  screen().view.height,
                  behind() + screen().lift,
                  false,
                  set?.shop,
                )}
              />
            )}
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
              {(village ? [] : won.people).map((who, index) => (
                <div
                  class="lm-abs"
                  style={{
                    left: `${present(PLACES[index], "a place to cheer")[wide() ? 1 : 0]}px`,
                    bottom: `${behind()}px`,
                    width: `${peopleWidth()}px`,
                    height: `${peopleWidth() * 1.25}px`,
                  }}
                >
                  <div
                    class="lm-breathe result-breathe"
                    style={{ "animation-delay": `${-1.1 * (index + 1)}s` }}
                  >
                    <Layers layers={[customer(set?.people ?? regulars, who, peopleWidth())]} />
                  </div>
                </div>
              ))}
              <Show when={!village}>
                <div
                  class="result-nenek"
                  style={{
                    left: `${wide() ? 640 : 504}px`,
                    bottom: `${behind()}px`,
                    width: `${nenekWidth()}px`,
                    height: `${nenekWidth() * 1.3}px`,
                  }}
                >
                  <div class="lm-breathe result-breathe">
                    <Layers layers={[at([nenekCheer], 0, 0, nenekWidth() / 100)]} />
                  </div>
                </div>
              </Show>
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
              <Show when={!village}>
                <div class="lm-abs" style={{ right: `${wide() ? 26 : 8}px`, bottom: "14px" }}>
                  <Oyen width={wide() ? 104 : 90} />
                </div>
              </Show>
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
