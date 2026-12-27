// The pictures of the two discounts in Nenek's bubble (design: HalfBlocks, FreeGroups). Every other
// help is the bakery's. The words under them say the answer, so they are only pictures.
import type { ItemKind } from "@laris/game/stages";
import { Repeat, Show } from "solid-js";
import type { Help } from "../../shift/help";
import { NenekBlocks } from "../bread/NenekBlocks";
import { dealArt } from "./art";
import "./deal.css";

// A long block for ten and small ones, the same in each row, with the half beside it.
function HalfBlocks(props: { price: number; compact: boolean }) {
  const half = () => props.price / 2;
  return (
    <div class={["deal-halves", { "deal-halves-compact": props.compact }]} aria-hidden="true">
      <Repeat count={2}>
        {(row) => (
          <div class="deal-halves-row" style={{ "--block": `var(--block-${row + 1})` }}>
            <Repeat count={Math.floor(half() / 10)}>
              {() => <span class="deal-ten">10</span>}
            </Repeat>
            <Repeat count={half() % 10}>{() => <span class="deal-one" />}</Repeat>
            <span class="deal-half-sum">{half()}</span>
          </div>
        )}
      </Repeat>
    </div>
  );
}

// Groups of three pieces, the third one of each crossed out.
function FreeGroups(props: { count: number; good: ItemKind; compact: boolean }) {
  return (
    <div class={["deal-groups", { "deal-groups-compact": props.compact }]} aria-hidden="true">
      <Repeat count={Math.ceil(props.count / 3)}>
        {(group) => (
          <div class="deal-group">
            <Repeat count={Math.min(3, props.count - group * 3)}>
              {(at) => (
                <span class={["deal-piece", { "deal-piece-free": at === 2 }]}>
                  <dealArt.Piece kind={props.good} width={25} />
                  <Show when={at === 2}>
                    <svg viewBox="0 0 28 28" width="28" height="28">
                      <path d="M5 5L23 23M23 5L5 23" />
                    </svg>
                  </Show>
                </span>
              )}
            </Repeat>
          </div>
        )}
      </Repeat>
    </div>
  );
}

export function DealBlocks(props: { help: Help; compact: boolean }) {
  const own = () => (props.help.kind === "own" ? props.help : null);
  const half = () => {
    const drawing = own()?.drawing;
    return drawing && "half" in drawing ? drawing : undefined;
  };
  const free = () => {
    const drawing = own()?.drawing;
    return drawing && "free" in drawing ? drawing : undefined;
  };
  return (
    <Show
      when={half() || free()}
      fallback={<NenekBlocks help={props.help} compact={props.compact} />}
    >
      <div class="nenek-drawing">
        <Show when={half()}>
          {(drawing) => <HalfBlocks price={drawing().half} compact={props.compact} />}
        </Show>
        <Show when={free()}>
          {(drawing) => (
            <FreeGroups count={drawing().free} good={drawing().good} compact={props.compact} />
          )}
        </Show>
      </div>
      <div class="lm-blocks-text nenek-under">{own()?.text}</div>
    </Show>
  );
}
