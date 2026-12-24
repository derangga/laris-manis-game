// What both ends of a shift share: the warung, the board on its ropes, Nenek and what she says,
// the jar, Oyen and the two buttons.
import type { Drawing } from "@laris/art/format";
import { closedSign } from "@laris/art/closed";
import { nenek, nenekCheer } from "@laris/art/nenek";
import { confetti } from "@laris/art/stars";
import type { StageId } from "@laris/game/stages";
import { createUniqueId, onSettled, Show, type Element } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { play } from "../sound/sound";
import { Button } from "../ui/Button";
import { at, Layers } from "../ui/layers";
import { Oyen } from "../ui/Oyen";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import { shop } from "../ui/shop";
import { SpeechBubble } from "../ui/SpeechBubble";
import { StageSign } from "../ui/StageSign";
import { SavingsJar } from "./SavingsJar";
import "./result.css";

// A tap that was meant for the shift may land this soon after it ends.
const GUARD_MS = 600;
const TOP = "xMidYMin slice";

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
  const shownAt = performance.now();
  let board!: HTMLElement;

  const press = (action: () => void) => () => {
    if (performance.now() - shownAt < GUARD_MS) return;
    play("tap");
    action();
  };

  // A screen reader hears the title and the result, and Tab goes on to the buttons.
  onSettled(() => board.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const wide = () => screen().wide;
        const lift = () => screen().lift;
        const behind = () => (wide() ? 90 : 86);
        const boardTop = () => props.boardTop[wide() ? 1 : 0];
        const boardLeft = () => (wide() ? 44 : 20);
        const boardWidth = () => (wide() ? 420 : 344);
        const stageLeft = () => screen().stageLeft;
        // From the top of the screen.
        const hangs = () => screen().view.height - screen().base.height - lift() + boardTop();
        const nenekWidth = () => (props.party ? (wide() ? 142 : 106) : wide() ? 150 : 116);
        const nenekLeft = () => (props.party ? (wide() ? 678 : 514) : wide() ? 662 : 512);
        const oyenWidth = () => (wide() ? 104 : 92);
        return (
          <>
            <Layers
              layers={shop(
                screen().view.width,
                screen().view.height,
                behind() + lift(),
                props.closing ?? false,
              )}
            />
            <Show when={props.party}>
              <Art drawings={[confetti]} class="result-confetti" preserveAspectRatio={TOP} />
            </Show>
            {[34, -39].map((inset) => (
              <div
                class="result-rope"
                style={{
                  left: `${stageLeft() + boardLeft() + (inset < 0 ? boardWidth() : 0) + inset}px`,
                  height: `${hangs() - 12}px`,
                }}
              />
            ))}
            <Show when={props.closing}>
              <div
                class="result-closed-sign"
                style={{ left: `${stageLeft() + (wide() ? 692 : 524)}px` }}
              >
                <Layers layers={[at([closedSign], 0, 0)]} />
                <span>{m.closed_sign()}</span>
              </div>
            </Show>
            <div class="result-sign">
              <StageSign>{m.stage_warung({ stage: props.stage })}</StageSign>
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
              <div
                class="lm-abs"
                style={{
                  left: `${wide() ? 536 : 392}px`,
                  bottom: `${wide() ? 18 : 14}px`,
                }}
              >
                <SavingsJar stars={props.jar} width={wide() ? 84 : 76} />
              </div>
              <div
                id={lineId}
                class="lm-abs lm-narrow"
                style={{
                  left: `${wide() ? 486 : 376}px`,
                  bottom: `${wide() ? 176 : 158}px`,
                  width: `${props.party ? (wide() ? 150 : 112) : wide() ? 164 : 126}px`,
                }}
              >
                <SpeechBubble speaker="nenek">{props.line}</SpeechBubble>
              </div>
              <div class="lm-abs" style={{ right: `${wide() ? 26 : 8}px`, bottom: "14px" }}>
                <Oyen width={oyenWidth()} />
              </div>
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
