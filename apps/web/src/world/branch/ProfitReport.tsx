// The board, Nenek's bubble and the ticket of the profit report (design: ProfitReportScreen).
import { busTicket } from "@laris/art/bus-ticket";
import type { Report } from "@laris/game/report";
import type { StageId } from "@laris/game/stages";
import { Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import { Button } from "../../ui/Button";
import { SpeechBubble } from "../../ui/SpeechBubble";
import { NenekBlocks } from "../bread/NenekBlocks";
import { present } from "../../present";
import { profitSays, ticketFor } from "./report";
import "./report.css";

// From the face of Nenek to the side of her bubble, whose tail reaches onto her hair.
const BESIDE = 8;
// How far from the left a bubble may reach: the board on a wide phone, the sign on a small one.
const LEFT = { wide: 240, small: 208 };

// Apart from the rest, as it goes where a screen reader hears what is said.
export function ProfitBubble(props: { stage: StageId; report: Report; layout: Layout }) {
  const says = () => profitSays(props.stage, props.report);
  // Beside her face on a wide phone. A small one has no room there, so it goes over her head.
  const bubble = () => {
    const { wide, scene, view, report } = props.layout;
    const nenek = present(report, "Nenek's place in the report");
    const right = wide ? scene - nenek.left + BESIDE : 4;
    const under = wide ? nenek.eyes + 24 : nenek.top + 8;
    return {
      right: `${right}px`,
      bottom: `${view.height - under}px`,
      "max-width": `${scene - right - (wide ? LEFT.wide : LEFT.small)}px`,
    };
  };
  return (
    <div
      class={["lm-abs lm-narrow report-bubble", { "report-wide": props.layout.wide }]}
      style={bubble()}
    >
      <SpeechBubble speaker="nenek">
        {/* The short line, as the long one does not fit between the board and her face. */}
        <NenekBlocks help={says()} compact />
        <Show when={says().kind !== "own"}>
          <div class="report-says">{says().text}</div>
        </Show>
      </SpeechBubble>
    </div>
  );
}

export function ProfitReport(props: {
  stage: StageId;
  report: Report;
  wide: boolean;
  onNext: () => void;
}) {
  const ticket = () => ticketFor(props.stage);
  return (
    <div class={["report", { "report-wide": props.wide }]}>
      <div class="lm report-board">
        <h2 class="report-title">{m.report_title()}</h2>
        <dl class="report-rows">
          <dt>{m.report_sold()}</dt>
          <dd>{props.report.sold}</dd>
          <dt>{m.report_cost()}</dt>
          <dd class="report-cost">{props.report.cost}</dd>
          <dt>{m.report_profit()}</dt>
          <dd class="report-profit">{props.report.solved ? props.report.profit : "?"}</dd>
        </dl>
        {/* The cost, and what is left of the sales over it. */}
        <div class="report-bar" aria-hidden="true">
          <span style={{ width: `${(props.report.cost / props.report.sold) * 100}%` }} />
          <span class={{ "report-earned": props.report.solved }} />
        </div>
      </div>
      <Show when={props.report.solved}>
        <div
          class="lm lm-appear report-ticket"
          role="img"
          aria-label={`${ticket().line} ${ticket().city}`}
        >
          <span class="report-stub">
            <Art drawings={[busTicket]} />
          </span>
          <span class="report-to">
            {ticket().line}
            <br />
            <b>{ticket().city}</b>
          </span>
        </div>
        <div class="report-next">
          <Button onClick={() => props.onNext()}>{m.next()}</Button>
        </div>
      </Show>
    </div>
  );
}
