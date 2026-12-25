// The items on the belt and the scanner at its end (design: BeltItem, Scanner). The belt itself is on
// the canvas, under the bag.
import { bundleWrap, scannerBody, scannerLight, scannerScreen } from "@laris/art/minimarket-belt";
import type { Customer } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { createMemo, For, onSettled, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { play } from "../../sound/sound";
import { beltRow, scannerAt } from "./belt";
import { basketOf, nameIn } from "./goods";
import "./basket.css";

type Item = Customer["items"][number];
type Place = ReturnType<typeof beltRow>["places"][number];

function Picture(props: { kind: Item["kind"]; width: number }) {
  return (
    <Art
      drawings={[basketOf(props.kind).drawing]}
      class="basket-piece"
      style={{ width: `${props.width}px` }}
    />
  );
}

// One item or one bundle, with the price of one piece on its tag.
function BeltItem(props: { item: Item; place: Place; onTap: () => void }) {
  const bundle = () => props.item.count !== undefined;
  const label = () => {
    const { kind, price, count, revealed } = props.item;
    const item = nameIn(kind);
    if (!revealed) {
      return m.basket_scan({ item: count === undefined ? item : `${count} ${item}` });
    }
    return count === undefined
      ? m.item_price({ item, price })
      : m.bread_price({ count, item, price });
  };
  const wrap = () => bundleWrap(props.place.width, props.place.height);
  return (
    <button
      type="button"
      class="lm lm-belt-item"
      style={{ width: `${props.place.width}px` }}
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
      {/* The class comes once, with the first scan, so a known item never slides again. */}
      <span
        class={["lm-belt-art", { "lm-belt-slide": props.item.revealed }]}
        style={{
          width: `${props.place.width}px`,
          height: `${props.place.height}px`,
          "--slide": `${props.place.slide}px`,
        }}
      >
        <span class="lm-pool" />
        <Show when={bundle()}>
          <Art
            drawings={[wrap()]}
            class="lm-abs basket-wrap"
            style={{
              left: "-2px",
              top: `${wrap().box[1]}px`,
              width: `${wrap().box[2]}px`,
            }}
          />
        </Show>
        <For each={props.place.spots}>
          {(spot) => (
            <span class="lm-abs" style={{ left: `${spot.x}px`, top: `${spot.y}px` }}>
              <Picture kind={props.item.kind} width={props.place.piece} />
            </span>
          )}
        </For>
      </span>
      <span
        class={[
          "lm-belt-tag",
          { "lm-belt-tag-hidden": !props.item.revealed, "lm-pop": props.item.revealed },
        ]}
      >
        <Show when={bundle()}>
          <Picture kind={props.item.kind} width={25} />
        </Show>
        <span>{props.item.revealed ? props.item.price : "?"}</span>
      </span>
    </button>
  );
}

// It says nothing that the tags and the live region do not.
function Scanner(props: { reading: number | undefined; wide: boolean }) {
  const found = () => props.reading !== undefined;
  const at = () => scannerAt(props.wide);
  return (
    <div
      class={["basket-scanner", { "basket-tight": !props.wide }]}
      aria-hidden="true"
      style={{ left: `${at().x}px`, scale: `${at().width / 54}` }}
    >
      <Art
        drawings={[
          scannerBody,
          scannerLight(found() ? "patience-good" : "red"),
          scannerScreen(found() ? "answer-right" : "key-soft"),
        ]}
      />
      <svg viewBox="0 0 54 92">
        <text x="27" y="25.5">
          {props.reading}
        </text>
      </svg>
    </div>
  );
}

// The items of one customer, who arrive together.
function Row(props: { items: Customer["items"]; wide: boolean; onTap: (item: number) => void }) {
  const row = () => beltRow(props.items, props.wide);
  onSettled(() => {
    play("belt");
  });
  return (
    <div class="basket-row" style={{ left: `${row().left}px`, gap: `${row().gap}px` }}>
      <For each={props.items} keyed={false}>
        {(item, i) => (
          <Show when={row().places[i]}>
            {(place) => <BeltItem item={item()} place={place()} onTap={() => props.onTap(i)} />}
          </Show>
        )}
      </For>
    </div>
  );
}

export function BeltView(props: {
  now: { readonly shift: Shift; readonly hud: { readonly stocked: boolean } };
  wide: boolean;
  onTap: (item: number) => void;
}) {
  const items = () => {
    const { phase, items: all } = props.now.shift.customer;
    return phase === "asking" && props.now.hud.stocked ? all : [];
  };
  // The price of the item scanned last, of this customer.
  const scanned = createMemo(
    (before?: { index: number; seen: ReadonlyArray<boolean>; price: number | undefined }) => {
      const { customer } = props.now.shift;
      // Each customer is another, also with two queues, where the choice shows one of them.
      const index = customer.phase === "choosing" ? -1 : props.now.shift.index;
      const same = before?.index === index ? before : undefined;
      const fresh = customer.items.find((item, i) => item.revealed && !same?.seen[i]);
      return {
        index,
        seen: customer.items.map((item) => item.revealed),
        price: fresh?.price ?? same?.price,
      };
    },
  );
  return (
    <>
      <Scanner reading={scanned().price} wide={props.wide} />
      <Show when={items().length > 0}>
        <Row items={items()} wide={props.wide} onTap={props.onTap} />
      </Show>
    </>
  );
}
