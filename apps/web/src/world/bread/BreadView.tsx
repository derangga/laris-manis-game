// The groups of bread on the counter, and what stands over the customer (design: BakeryShiftScreen).
import type { Customer, Look } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage } from "@laris/game/stages";
import { For, Repeat, Show } from "solid-js";
import type { Element } from "solid-js";
import { openBox } from "@laris/art/bakery-packing";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import { isWaiting } from "../../shift/moments";
import { SpeechBubble } from "../../ui/SpeechBubble";
import { breadOf } from "./goods";
import { PackingView } from "./PackingView";
import { Piece } from "./Piece";
import "./bread.css";

type Item = Customer["items"][number];

// Alone on the counter, loose pieces lie in rows of five (design: BreadGroup).
function aloneOf(count: number, wide: boolean) {
  const columns = Math.min(5, count);
  const size = () => {
    if (count <= 3) {
      return wide ? 74 : 66;
    }
    return wide ? 50 : 44;
  };
  const piece = size();
  return { columns, piece, up: Math.round(piece * (wide ? 0.74 : 0.8)) };
}

// Beside full boxes or another kind they take less room.
function besideOf(count: number, wide: boolean, boxes: number) {
  const inFives = () => {
    if (count > 6) {
      return 5;
    }
    return count > 2 ? Math.ceil(count / 2) : count;
  };
  const columns = boxes > 1 ? Math.min(2, count) : inFives();
  const size = () => {
    // Beside the other kind, which may be in a box.
    if (!boxes) {
      return wide ? 48 : 34;
    }
    if (boxes > 1) {
      return wide ? 40 : 25;
    }
    if (columns > 3) {
      return wide ? 42 : 25;
    }
    return wide ? 46 : 34;
  };
  const piece = size();
  return { columns, piece, up: Math.round(piece * 0.66) };
}

function stackOf(count: number, wide: boolean, boxes: number, pair: boolean) {
  const { columns, piece, up } =
    boxes || pair ? besideOf(count, wide, boxes) : aloneOf(count, wide);
  const rows = Math.ceil(count / columns);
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

// The loose pieces on their plate.
function Loose(props: { kind: Item["kind"]; count: number; stack: ReturnType<typeof stackOf> }) {
  return (
    <>
      <span class="lm-pool" />
      <span class="lm-plate" style={{ height: `${props.stack.plate}px` }} />
      <Repeat count={props.count}>
        {(i) => (
          <span class="lm-abs" style={props.stack.at(i)}>
            <Piece kind={props.kind} width={props.stack.piece} />
          </span>
        )}
      </Repeat>
    </>
  );
}

// A box of ten that is still open, five to a row.
function OpenBox(props: { kind: Item["kind"]; cell: number }) {
  const width = () => props.cell * 5 + 14;
  const height = () => props.cell * 2 + 20;
  return (
    <span class="pack-open" style={{ width: `${width()}px`, height: `${height()}px` }}>
      <span class="lm-pool" />
      <Art drawings={[openBox(width(), height())]} class="pack-art" />
      <Repeat count={10}>
        {(i) => (
          <span
            class="lm-abs"
            style={{
              left: `${7 + (i % 5) * props.cell}px`,
              top: `${5 + Math.floor(i / 5) * (props.cell + 1)}px`,
            }}
          >
            <Piece kind={props.kind} width={props.cell} />
          </span>
        )}
      </Repeat>
    </span>
  );
}

// One button for all the pieces. Its tag has the price of one.
function BreadGroup(props: {
  item: Item;
  boxes: number;
  // Another kind lies beside it.
  pair: boolean;
  wide: boolean;
  onTap: () => void;
}) {
  const count = () => props.item.count ?? 1;
  const loose = () => count() - props.boxes * 10;
  const stack = () => stackOf(loose(), props.wide, props.boxes, props.pair);
  const cell = () => {
    if (props.wide) {
      return 28;
    }
    return props.boxes > 1 ? 17 : 23;
  };
  const size = () => ({ width: `${stack().width}px`, height: `${stack().height}px` });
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
      <Show
        when={props.boxes}
        fallback={
          <span class="lm-group-things" style={size()}>
            <Loose kind={props.item.kind} count={loose()} stack={stack()} />
          </span>
        }
      >
        <span class="lm-group-things pack-row">
          <Repeat count={props.boxes}>
            {() => <OpenBox kind={props.item.kind} cell={cell()} />}
          </Repeat>
          <Show when={loose() > 0}>
            <span class="pack-loose" style={size()}>
              <Loose kind={props.item.kind} count={loose()} stack={stack()} />
            </span>
          </Show>
        </span>
      </Show>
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
  now: {
    readonly shift: Shift;
    readonly hud: {
      readonly packing: boolean;
      readonly closed: boolean;
      readonly stocked: boolean;
      readonly talking: boolean;
    };
  };
  wide: boolean;
  onTap: (item: number) => void;
  onTray: (tray: number) => void;
}) {
  const customer = () => props.now.shift.customer;
  const trays = () => {
    const { packing, stocked, talking } = props.now.hud;
    return packing && stocked && talking;
  };
  const items = () => {
    const { packing, stocked } = props.now.hud;
    return customer().phase === "asking" && stocked && !packing ? customer().items : [];
  };
  return (
    <>
      <Show when={trays()}>
        <PackingView
          customer={customer()}
          closed={props.now.hud.closed}
          wide={props.wide}
          onTray={props.onTray}
        />
      </Show>
      <div class={["bread-row", { "bread-row-wide": props.wide }]}>
        <For each={items()} keyed={false}>
          {(item, i) => (
            <BreadGroup
              item={item()}
              boxes={i === 0 ? (customer().packing?.boxes ?? 0) : 0}
              pair={items().length > 1}
              wide={props.wide}
              onTap={() => props.onTap(i)}
            />
          )}
        </For>
      </div>
    </>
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
    const asks = isWaiting(customer) && !customer.misses && !customer.worstMisses;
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
