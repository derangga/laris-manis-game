// What both ends of a shift share: the shop, the board on its ropes, Nenek and what she says,
// the jar, Oyen and the two buttons.
import type { Drawing } from "@laris/art/format";
import {
  closedSign,
  duskShade,
  duskSky,
  duskVillage,
  duskWindows,
  lamp,
  lampGlow,
  rollingDoor,
} from "@laris/art/closed";
import { confetti, nenekCheer } from "@laris/art/cheer";
import { nenek } from "@laris/art/nenek";
import type { StageId } from "@laris/game/stages";
import { createSignal, createUniqueId, onSettled, Show, untrack } from "solid-js";
import type { Element } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import { dropSolid, endOf } from "../shift/view";
import type { Solid } from "../shift/view";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import { Oyen } from "../ui/Oyen";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import { shop } from "../ui/shop";
import { SpeechBubble } from "../ui/SpeechBubble";
import { StageSign } from "../ui/StageSign";
import { Village } from "../ui/Village";
import { setFor } from "../world/load";
import { SavingsJar } from "./SavingsJar";
import "./result.css";

const TOP = "xMidYMin slice";
// The warung's evening, by name: the market shares this art, and a namespace would cost a chunk.
const WARUNG_EVENING = {
  closedSign,
  duskShade,
  duskSky,
  duskVillage,
  duskWindows,
  lamp,
  lampGlow,
  rollingDoor,
};

export function Stall(props: {
  stage: StageId;
  title: string;
  // The ids of what a screen reader reads after the title.
  describedBy: string;
  // The evening after a failed shift.
  closing?: boolean;
  // Nenek cheers, under confetti.
  party?: boolean;
  jar: number;
  // Customers served in the shift, for what a world's room shows of them.
  served: number;
  // Something hangs over the right side of the board, up to where the bubble is.
  badge?: boolean;
  line: string;
  // The top of the board on a small and on a wide phone.
  boardTop: readonly [narrow: number, wide: number];
  quiet: { icon: Drawing; label: string; onClick: () => void };
  action: { label: string; onClick: () => void };
  // The board's content below its title.
  children: (wide: () => boolean) => Element;
}) {
  const titleId = createUniqueId();
  const lineId = createUniqueId();
  const press = tapGuard();
  let board!: HTMLElement;
  // The shift before it had the set.
  const stage = untrack(() => props.stage);
  // Read again when it draws: a set that was 3D gets its drawings on the way to 2D.
  const drawn = () => present(setFor(stage), "the set of the stage");
  const set = drawn();
  const dusk = () => drawn().evening ?? WARUNG_EVENING;
  const rope = set.rope && `var(--${set.rope})`;

  const [solid, setSolid] = createSignal(endOf(untrack(() => props.stage)));
  // It cannot draw, so this result is 2D, and the next shift too.
  const fail = () => {
    // The 2D stall needs its drawings. A world that is 3D has to wait for them.
    if (drawn().shop) {
      setSolid(undefined);
    }
    dropSolid().then(
      () => setSolid(undefined),
      () => {},
    );
  };

  // A screen reader hears the title and the result, and Tab goes on to the buttons.
  onSettled(() => board.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const wide = () => screen().wide;
        const lift = () => screen().lift;
        const sized = ([narrow, broad]: readonly [number, number]) => (wide() ? broad : narrow);
        const behind = () => (wide() ? 90 : 86);
        const boardTop = () => props.boardTop[wide() ? 1 : 0];
        const boardLeft = () => (wide() ? 44 : 20);
        const boardWidth = () => (wide() ? 420 : 344);
        const stageLeft = () => screen().stageLeft;
        // From the top of the screen.
        const hangs = () => screen().view.height - screen().base.height - lift() + boardTop();
        const nenekWidth = () => sized(props.party ? [106, 142] : [116, 150]);
        const nenekLeft = () => sized(props.party ? [514, 678] : [512, 662]);
        const oyenWidth = () => (wide() ? 104 : 92);
        const spots = () =>
          solid()?.resultLayout(screen()) ?? {
            bubble: {
              left: wide() ? 486 : 376,
              bottom: wide() ? 176 : 158,
              width: sized(props.party ? [112, 150] : [126, 164]),
            },
            jar: { left: wide() ? 536 : 392, bottom: wide() ? 18 : 14, width: wide() ? 84 : 76 },
            sign: { left: stageLeft() + (wide() ? 692 : 524), top: 26 },
          };
        // In 2D the bubble is under it.
        const aside = () => (solid() && props.badge ? sized([28, 38]) : 0);
        return (
          <>
            <Show
              when={solid()}
              keyed
              fallback={
                <Layers
                  layers={shop(
                    screen().view.width,
                    screen().view.height,
                    behind() + lift(),
                    props.closing ? dusk() : false,
                    drawn().endShops?.[stage] ?? drawn().shop,
                  )}
                />
              }
            >
              {(solid: Solid) => (
                <Village
                  solid={solid}
                  backdrop={props.closing ? "closing" : "cheer"}
                  screen={screen()}
                  stage={props.stage}
                  served={props.served}
                  onFail={fail}
                />
              )}
            </Show>
            <Show when={props.party}>
              <Art drawings={[confetti]} class="result-confetti" preserveAspectRatio={TOP} />
            </Show>
            {[34, -39].map((inset) => (
              <div
                class="result-rope"
                style={{
                  left: `${stageLeft() + boardLeft() + (inset < 0 ? boardWidth() : 0) + inset}px`,
                  height: `${hangs() - 12}px`,
                  background: rope,
                }}
              />
            ))}
            <Show when={props.closing}>
              <div
                class="result-closed-sign"
                style={{ left: `${spots().sign.left}px`, top: `${spots().sign.top}px` }}
              >
                <Layers layers={[at([set.closedSign ?? dusk().closedSign], 0, 0)]} />
                <span>{m.closed_sign()}</span>
              </div>
            </Show>
            <div class="result-sign">
              <StageSign>
                {set.map?.stageName(props.stage) ?? m.stage_warung({ stage: props.stage })}
              </StageSign>
            </div>
            <div
              class="result-stage"
              style={{
                left: `${stageLeft()}px`,
                bottom: `${lift()}px`,
                width: `${screen().base.width}px`,
                height: `${screen().base.height}px`,
              }}
            >
              <section
                class={["result-board", { "result-board-closed": props.closing }]}
                style={{
                  left: `${boardLeft()}px`,
                  top: `${boardTop()}px`,
                  width: `${boardWidth()}px`,
                }}
                tabindex="-1"
                aria-labelledby={titleId}
                aria-describedby={`${props.describedBy} ${lineId}`}
                ref={(element) => (board = element)}
              >
                <h1
                  id={titleId}
                  class="result-title"
                  style={{ "font-size": props.closing && !wide() ? "28px" : undefined }}
                >
                  {props.title}
                </h1>
                {props.children(wide)}
              </section>
              <Show when={!solid()}>
                <div
                  class="result-nenek"
                  style={{
                    left: `${nenekLeft()}px`,
                    bottom: `${behind()}px`,
                    width: `${nenekWidth()}px`,
                    height: `${nenekWidth() * 1.3}px`,
                    // Calm, she is cut to her box. Cheering, her arms reach past it.
                    overflow: props.party ? "visible" : "hidden",
                  }}
                >
                  <div class="lm-breathe result-breathe">
                    <Layers
                      layers={[at([props.party ? nenekCheer : nenek], 0, 0, nenekWidth() / 100)]}
                    />
                  </div>
                </div>
              </Show>
              <div
                class="lm-abs"
                style={{
                  left: `${spots().jar.left}px`,
                  bottom: `${spots().jar.bottom}px`,
                }}
              >
                <SavingsJar stars={props.jar} width={spots().jar.width} color={set.color} />
              </div>
              <div
                id={lineId}
                class="lm-abs lm-narrow"
                style={{
                  left: `${spots().bubble.left + aside()}px`,
                  bottom: `${spots().bubble.bottom}px`,
                  width: `${spots().bubble.width - aside()}px`,
                }}
              >
                <SpeechBubble speaker="nenek">{props.line}</SpeechBubble>
              </div>
              <Show when={!solid()}>
                <div class="lm-abs" style={{ right: `${wide() ? 26 : 8}px`, bottom: "14px" }}>
                  <Oyen width={oyenWidth()} />
                </div>
              </Show>
              <div
                class="result-buttons"
                style={{
                  left: `${boardLeft()}px`,
                  width: `${boardWidth()}px`,
                  bottom: `${wide() ? 18 : 16}px`,
                }}
              >
                <QuietButton icon={props.quiet.icon} onClick={press(() => props.quiet.onClick())}>
                  {props.quiet.label}
                </QuietButton>
                <Button onClick={press(() => props.action.onClick())}>{props.action.label}</Button>
              </div>
            </div>
          </>
        );
      }}
    </ScaledScreen>
  );
}
