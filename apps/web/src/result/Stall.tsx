// What both ends of a shift share: the shop, the board on its ropes, Nenek and what she says,
// the jar, Oyen and the two buttons.
import type { Drawing } from "@laris/art/format";
import { closedSign } from "@laris/art/closed";
import { confetti } from "@laris/art/cheer";
import type { StageId } from "@laris/game/stages";
import { createUniqueId, onSettled, Show, untrack } from "solid-js";
import type { Element } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import { endOf } from "../shift/view";
import { Button } from "../ui/Button";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import { SpeechBubble } from "../ui/SpeechBubble";
import { StageSign } from "../ui/StageSign";
import { Village } from "../ui/Village";
import { setFor } from "../world/load";
import { SavingsJar } from "./SavingsJar";
import "./result.css";

const TOP = "xMidYMin slice";
// A village that cannot draw leaves the board without a shop behind it, and both buttons go on.
const noShop = () => {};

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
  const set = present(setFor(stage), "the set of the stage");
  const rope = set.rope && `var(--${set.rope})`;

  // The shift drew it, and a dev page that opens a result loads it first.
  const village = present(endOf(stage), "the village of the result");

  // A screen reader hears the title and the result, and Tab goes on to the buttons.
  onSettled(() => board.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const wide = () => screen().wide;
        const lift = () => screen().lift;
        const sized = ([narrow, broad]: readonly [number, number]) => (wide() ? broad : narrow);
        const boardTop = () => props.boardTop[wide() ? 1 : 0];
        const boardLeft = () => (wide() ? 44 : 20);
        const boardWidth = () => (wide() ? 420 : 344);
        const stageLeft = () => screen().stageLeft;
        // From the top of the screen.
        const hangs = () => screen().view.height - screen().base.height - lift() + boardTop();
        const spots = () => village.resultLayout(screen());
        const aside = () => (props.badge ? sized([28, 38]) : 0);
        return (
          <>
            <Village
              village={village}
              backdrop={props.closing ? "closing" : "cheer"}
              screen={screen()}
              stage={props.stage}
              served={props.served}
              onFail={noShop}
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
                  background: rope,
                }}
              />
            ))}
            <Show when={props.closing}>
              <div
                class="result-closed-sign"
                style={{ left: `${spots().sign.left}px`, top: `${spots().sign.top}px` }}
              >
                <Layers layers={[at([set.closedSign ?? closedSign], 0, 0)]} />
                <span>{m.closed_sign()}</span>
              </div>
            </Show>
            <div class="result-sign">
              <StageSign>
                {set.change?.sign(props.stage) ?? m.stage_warung({ stage: props.stage })}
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
