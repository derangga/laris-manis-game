// The groups of bread on the counter (design: BakeryShiftScreen).
import type { Customer } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { For, Repeat, Show, untrack } from "solid-js";
import { m } from "../../paraglide/messages.js";
import { breadOf } from "./goods";
import type { OrderArt } from "../set";
import { breadArt } from "./art";
import type { BreadArt } from "./art";
import { PackingView } from "./PackingView";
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
function Loose(props: {
  art: BreadArt;
  kind: Item["kind"];
  count: number;
  stack: ReturnType<typeof stackOf>;
}) {
  return (
    <>
      <span class="lm-pool" />
      <props.art.Plate width={props.stack.width} height={props.stack.plate} />
      <Repeat count={props.count}>
        {(i) => (
          <span class="lm-abs" style={props.stack.at(i)}>
            <props.art.Piece kind={props.kind} width={props.stack.piece} />
          </span>
        )}
      </Repeat>
    </>
  );
}

// A box of ten that is still open, five to a row.
function OpenBox(props: { art: BreadArt; kind: Item["kind"]; cell: number }) {
  const width = () => props.cell * 5 + 14;
  const height = () => props.cell * 2 + 20;
  return (
    <span class="pack-open" style={{ width: `${width()}px`, height: `${height()}px` }}>
      <span class="lm-pool" />
      <props.art.OpenBox width={width()} height={height()} />
      <Repeat count={10}>
        {(i) => (
          <span
            class="lm-abs"
            style={{
              left: `${7 + (i % 5) * props.cell}px`,
              top: `${5 + Math.floor(i / 5) * (props.cell + 1)}px`,
            }}
          >
            <props.art.Piece kind={props.kind} width={props.cell} />
          </span>
        )}
      </Repeat>
    </span>
  );
}

// One button for all the pieces. Its tag has the price of one.
function BreadGroup(props: {
  art: BreadArt;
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
            <Loose art={props.art} kind={props.item.kind} count={loose()} stack={stack()} />
          </span>
        }
      >
        <span class="lm-group-things pack-row">
          <Repeat count={props.boxes}>
            {() => <OpenBox art={props.art} kind={props.item.kind} cell={cell()} />}
          </Repeat>
          <Show when={loose() > 0}>
            <span class="pack-loose" style={size()}>
              <Loose art={props.art} kind={props.item.kind} count={loose()} stack={stack()} />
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
        <props.art.Piece kind={props.item.kind} width={28} />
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
  art: OrderArt;
  onTap: (item: number) => void;
  onTray: (tray: number) => void;
}) {
  // A screen never changes its pictures.
  const art = breadArt(untrack(() => props.art));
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
          art={art}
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
              art={art}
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
