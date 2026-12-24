// The Jagoan Warung badge, as BadgeScreen of the mockup: two customers and Nenek cheer.
import { badge } from "@laris/art/badge";
import { nenekCheer } from "@laris/art/nenek";
import { eyes, faceHappy, regulars } from "@laris/art/regulars";
import { confetti } from "@laris/art/stars";
import { createUniqueId, onSettled } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { SavingsJar } from "../result/SavingsJar";
import { play } from "../sound/sound";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import { Oyen } from "../ui/Oyen";
import { ScaledScreen } from "../ui/ScaledScreen";
import { shop } from "../ui/shop";
// The jar's count, the confetti and the stage are those of the results.
import "../result/result.css";
import "./badge.css";

const TOP = "xMidYMin slice";
// Who cheers, and where on a small and on a wide phone.
const PEOPLE = [
  { who: "ibu", left: [-2, 20] },
  { who: "kid", left: [80, 134] },
] as const;

// A customer without arms, `width` wide in their 160 x 200 frame.
const customer = (who: "ibu" | "kid", width: number) =>
  at(
    [regulars[who].torso, regulars[who].head, eyes, faceHappy, regulars[who].cover],
    0,
    0,
    width / 160,
  );

export function BadgeScreen(props: { onDone: () => void }) {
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
            <Layers
              layers={shop(
                screen().view.width,
                screen().view.height,
                behind() + screen().lift,
                false,
              )}
            />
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
              {PEOPLE.map(({ who, left }, index) => (
                <div
                  class="lm-abs"
                  style={{
                    left: `${left[wide() ? 1 : 0]}px`,
                    bottom: `${behind()}px`,
                    width: `${peopleWidth()}px`,
                    height: `${peopleWidth() * 1.25}px`,
                  }}
                >
                  <div
                    class="lm-breathe result-breathe"
                    style={{ "animation-delay": `${-1.1 * (index + 1)}s` }}
                  >
                    <Layers layers={[customer(who, peopleWidth())]} />
                  </div>
                </div>
              ))}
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
                  drawings={[badge]}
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
                    {m.badge_title()}
                  </h1>
                  <p id={lineId}>{m.badge_line()}</p>
                </section>
              </div>
              <div class="lm-abs" style={{ left: `${wide() ? 90 : 44}px`, bottom: "16px" }}>
                <SavingsJar stars={12} width={76} />
              </div>
              <div class="lm-abs" style={{ right: `${wide() ? 26 : 8}px`, bottom: "14px" }}>
                <Oyen width={wide() ? 104 : 90} />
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
