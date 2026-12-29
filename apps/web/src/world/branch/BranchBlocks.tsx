// The pictures of World 6 in Nenek's bubble (design: PercentBar, ShellGroups, BoxRows, StepList).
// Jumps and the bakery's rows are in NenekBlocks.
import { shell } from "@laris/art/branch-marks";
import { For, Repeat, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Help } from "../../shift/help";
import { NenekBlocks } from "../bread/NenekBlocks";
import { BoxPicture } from "./art";
import "./branch.css";

// Equal parts with one of them red. A part of ten is too narrow for its number.
function PercentBar(props: { percent: number; of: number; wide: boolean }) {
  const parts = () => 100 / props.percent;
  const one = () => props.of / parts();
  const tenth = () => (props.wide ? m.nenek_parts({ one: one() }) : m.nenek_part({ one: one() }));
  const width = () => ({ 10: 11, 4: 28, 2: 54 })[parts()] ?? 28;
  return (
    <div>
      <div class="lm branch-bar" aria-hidden="true">
        <Repeat count={parts()}>
          {() => <span style={{ width: `${width()}px` }}>{parts() > 4 ? "" : one()}</span>}
        </Repeat>
      </div>
      <div class="lm branch-bar-line">
        {parts() > 4 ? tenth() : `${props.of} : ${parts()} = ${one()}`}
      </div>
    </div>
  );
}

// The shells in groups of five.
function ShellGroups(props: { shells: number }) {
  return (
    <div
      class="lm branch-fives"
      role="img"
      aria-label={m.nenek_fives({ groups: props.shells / 5 })}
    >
      <Repeat count={props.shells / 5}>
        {() => (
          <span>
            <Repeat count={5}>{() => <Art drawings={[shell]} />}</Repeat>
          </span>
        )}
      </Repeat>
    </div>
  );
}

// One row for each full box, with the running total.
function BoxRows(props: { boxes: number; price: number }) {
  return (
    <div class="lm branch-boxes">
      <Repeat count={props.boxes}>
        {(row) => (
          <div>
            <BoxPicture width={18} />
            <span>10 × {props.price}</span>
            <span class="branch-box-sum">{(row + 1) * 10 * props.price}</span>
          </div>
        )}
      </Repeat>
    </div>
  );
}

// The stops of a jump from top to bottom.
function StepList(props: { numbers: ReadonlyArray<number> }) {
  const by = (at: number) => {
    const step = (props.numbers[at] ?? 0) - (props.numbers[at - 1] ?? 0);
    return `${step < 0 ? "−" : "+"}${Math.abs(step)}`;
  };
  const said = () =>
    props.numbers.map(String).reduce((first, second) => m.jump_then({ first, second }));
  return (
    <div>
      <span class="lm-heard">{said()}</span>
      <div class="lm branch-steps" aria-hidden="true">
        <For each={props.numbers}>
          {(number, at) => (
            <div>
              <span class="branch-step-line" />
              <span class="branch-step-dot" />
              <span class="branch-step-n">{number}</span>
              <span class="branch-step-by">{at() ? by(at()) : ""}</span>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

export function BranchBlocks(props: { help: Help; compact: boolean }) {
  const own = () => (props.help.kind === "own" ? props.help : null);
  const bar = () => {
    const drawing = own()?.drawing;
    return drawing && "percent" in drawing ? drawing : undefined;
  };
  const fives = () => {
    const drawing = own()?.drawing;
    return drawing && "shells" in drawing ? drawing : undefined;
  };
  const boxes = () => {
    const drawing = own()?.drawing;
    return drawing && "boxes" in drawing ? drawing : undefined;
  };
  const steps = () => {
    const drawing = own()?.drawing;
    return drawing && "steps" in drawing ? drawing : undefined;
  };
  return (
    <Show
      when={bar() || fives() || boxes() || steps()}
      fallback={<NenekBlocks help={props.help} compact={props.compact} />}
    >
      <div class="nenek-drawing">
        <Show when={bar()}>
          {(sum) => <PercentBar percent={sum().percent} of={sum().of} wide={sum().wide} />}
        </Show>
        <Show when={fives()}>{(sum) => <ShellGroups shells={sum().shells} />}</Show>
        <Show when={boxes()}>{(sum) => <BoxRows boxes={sum().boxes} price={sum().price} />}</Show>
        <Show when={steps()}>{(sum) => <StepList numbers={sum().steps} />}</Show>
      </div>
      <div class="lm-blocks-text nenek-under">{own()?.text}</div>
    </Show>
  );
}
