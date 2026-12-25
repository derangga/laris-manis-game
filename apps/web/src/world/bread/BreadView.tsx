// The groups of bread on the counter, and what stands over the customer (design: BakeryShiftScreen).
import type { Customer, Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { For, Repeat, Show } from "solid-js";
import type { Element } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import { SpeechBubble } from "../../ui/SpeechBubble";
import { breadOf } from "./goods";
import "./bread.css";

type Item = Customer["items"][number];

// Loose pieces lie in rows of five (design: BreadGroup).
function stackOf(count: number, wide: boolean) {
  const columns = Math.min(5, count);
  const rows = Math.ceil(count / columns);
  const size = () => {
    if (count <= 3) {
      return wide ? 74 : 66;
    }
    return wide ? 50 : 44;
  };
  const piece = size();
  const up = Math.round(piece * (wide ? 0.74 : 0.8));
  return {
    piece,
    width: columns * piece + 14,
    height: Math.round(piece * 1.03) + up * (rows - 1) + 6,
    plate: 22 + up * (rows - 1),
    at: (i: number) => ({
      left: `${7 + (i % columns) * piece}px`,
      top: `${Math.floor(i / columns) * up}px`,
    }),
  };
}

function Piece(props: { kind: Item["kind"]; width: number }) {
  return (
    <Art
      drawings={[breadOf(props.kind).drawing]}
      class="bread-piece"
      style={{ width: `${props.width}px` }}
    />
  );
}

// One button for all the pieces. Its tag has the price of one.
function BreadGroup(props: { item: Item; wide: boolean; onTap: () => void }) {
  const count = () => props.item.count ?? 1;
  const stack = () => stackOf(count(), props.wide);
  const label = () => {
    const { kind, price, revealed } = props.item;
    const item = breadOf(kind).name().toLowerCase();
    return revealed
      ? m.bread_price({ count: count(), item, price })
      : m.bread_peek({ count: count(), item });
  };
  return (
    <button
      type="button"
      class="lm lm-group"
      aria-label={label()}
      onPointerDown={(event) => {
        if (event.button === 0) {
          props.onTap();
        }
      }}
      // A keyboard or a screen reader only clicks, with no count.
      onClick={(event) => {
        if (event.detail === 0) {
          props.onTap();
        }
      }}
    >
      <span
        class="lm-group-things"
        style={{ width: `${stack().width}px`, height: `${stack().height}px` }}
      >
        <span class="lm-pool" />
        <span class="lm-plate" style={{ height: `${stack().plate}px` }} />
        <Repeat count={count()}>
          {(i) => (
            <span class="lm-abs" style={stack().at(i)}>
              <Piece kind={props.item.kind} width={stack().piece} />
            </span>
          )}
        </Repeat>
      </span>
      <span
        class={[
          "lm-each",
          { "lm-each-hidden": !props.item.revealed, "lm-pop": props.item.revealed },
        ]}
      >
        <Piece kind={props.item.kind} width={28} />
        <span>{props.item.revealed ? props.item.price : "?"}</span>
      </span>
    </button>
  );
}

export function BreadView(props: {
  items: ReadonlyArray<Item>;
  wide: boolean;
  onTap: (item: number) => void;
}) {
  return (
    <div class={["bread-row", { "bread-row-wide": props.wide }]}>
      <For each={props.items} keyed={false}>
        {(item, i) => <BreadGroup item={item()} wide={props.wide} onTap={() => props.onTap(i)} />}
      </For>
    </div>
  );
}

const NAMES: Partial<Record<Look, () => string>> = {
  pos: m.name_pos,
  guru: m.name_guru,
  kribo: m.name_kribo,
  mempelai: m.name_mempelai,
  pengantin: m.name_pengantin,
};

// Heads and hats that reach further right.
const WIDE_HEADS: ReadonlySet<Look> = new Set(["kid", "kakek", "adik", "tante", "pos", "kribo"]);

export function BreadBubble(props: { shift: Shift; layout: Layout; children: Element }) {
  const look = () => props.shift.customer.regular;
  const brim = () => {
    if (!WIDE_HEADS.has(look())) {
      return 0;
    }
    return props.layout.wide ? 10 : 5;
  };
  // Only while the new customer of the stage asks, before a wrong answer.
  const name = () => {
    const { stage, customer } = props.shift;
    const { first }: Stage = STAGES[stage];
    const asks = customer.phase === "asking" && !customer.misses && !customer.worstMisses;
    return asks && first?.includes(look()) ? NAMES[look()]?.() : undefined;
  };
  const left = () => props.layout.bubble.x + brim();
  return (
    <>
      <Show when={name()}>
        {(shown) => (
          <div
            class="lm lm-abs lm-name lm-pop"
            style={{
              left: `${left() + (props.layout.wide ? 14 : 12)}px`,
              top: `${props.layout.bubble.y - 9}px`,
            }}
          >
            {shown()}
          </div>
        )}
      </Show>
      <div
        class="lm-abs bread-says"
        style={{ left: `${left()}px`, top: `${props.layout.bubble.y + (name() ? 18 : 0)}px` }}
      >
        <SpeechBubble maxWidth={props.layout.bubble.maxWidth - (props.layout.wide ? 0 : brim())}>
          {props.children}
        </SpeechBubble>
      </div>
    </>
  );
}
