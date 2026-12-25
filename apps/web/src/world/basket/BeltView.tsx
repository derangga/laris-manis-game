// The items on the belt and the scanner at its end (design: BeltItem, Scanner). The belt itself is on
// the canvas, under the bag.
import { bundleWrap, scannerBody, scannerLight, scannerScreen } from "@laris/art/minimarket-belt";
import type { Customer, ShelfAction } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { createMemo, For, onSettled, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { isGuiding } from "../../shift/guide";
import { play } from "../../sound/sound";
import { beltRow, scannerAt, searching } from "./belt";
import { nameIn } from "./goods";
import { Picture } from "./Picture";
import { Shelf } from "./Shelf";
import "./basket.css";

type Item = Customer["items"][number];
type Place = ReturnType<typeof beltRow>["places"][number];

// One item or one bundle, with the price of one piece on its tag.
function BeltItem(props: {
  item: Item;
  place: Place;
  // The one with no price in the computer, and whether it is being looked for now.
  missing: boolean;
  search: boolean;
  onTap: () => void;
}) {
  const bundle = () => props.item.count !== undefined;
  const label = () => {
    const { kind, price, count, revealed } = props.item;
    const item = nameIn(kind);
    if (props.search) {
      return m.basket_search({ item });
    }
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
      data-missing={props.missing ? "" : undefined}
      onPointerDown={(event) => {
        if (event.button === 0) {
          // The shelf comes under the finger, and the browser's own focus would miss it.
          if (props.search) {
            event.preventDefault();
          }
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
        class={["lm-belt-art", { "lm-belt-slide": props.item.revealed || props.search }]}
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
        <For each={props.place.spots} keyed={false}>
          {(spot) => (
            <span class="lm-abs" style={{ left: `${spot().x}px`, top: `${spot().y}px` }}>
              <Picture kind={props.item.kind} width={props.place.piece} />
            </span>
          )}
        </For>
      </span>
      <span
        class={[
          "lm-belt-tag",
          {
            "lm-belt-tag-hidden": !props.item.revealed,
            "lm-belt-tag-search": props.search,
            "lm-pop": props.item.revealed,
          },
        ]}
      >
        <Show when={bundle()}>
          <Picture kind={props.item.kind} width={25} />
        </Show>
        <Show when={props.search}>
          <svg class="basket-lens" viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
            <circle cx="10" cy="10" r="6.5" />
            <path d="M15 15L21 21" />
          </svg>
        </Show>
        <span>{props.item.revealed ? props.item.price : "?"}</span>
      </span>
    </button>
  );
}

// It says nothing that the tags and the live region do not. "?": it has no price for the item.
function Scanner(props: { reading: number | "?" | undefined; wide: boolean }) {
  const found = () => props.reading !== undefined && props.reading !== "?";
  const screen = () => {
    if (found()) {
      return "answer-right";
    }
    return props.reading === "?" ? "tag-hidden" : "key-soft";
  };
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
          scannerScreen(screen()),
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
function Row(props: { customer: Customer; wide: boolean; onTap: (item: number) => void }) {
  const row = () => beltRow(props.customer.items, props.wide);
  onSettled(() => {
    play("belt");
  });
  return (
    <div class="basket-row" style={{ left: `${row().left}px`, gap: `${row().gap}px` }}>
      <For each={props.customer.items} keyed={false}>
        {(item, i) => (
          <Show when={row().places[i]}>
            {(place) => (
              <BeltItem
                item={item()}
                place={place()}
                missing={props.customer.missing?.item === i}
                search={searching(props.customer) === i}
                onTap={() => props.onTap(i)}
              />
            )}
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
  onShelf: (action: ShelfAction) => void;
}) {
  const stocked = () => props.now.shift.customer.phase === "asking" && props.now.hud.stocked;
  // Never of one who left: the rules may keep theirs open.
  const open = () =>
    props.now.shift.customer.phase === "asking" && !!props.now.shift.customer.missing?.open;
  // The price of the item scanned last, of this customer.
  const scanned = createMemo(
    (before?: {
      index: number;
      seen: ReadonlyArray<boolean>;
      lost: boolean;
      price: number | "?" | undefined;
    }) => {
      const { customer } = props.now.shift;
      // Each customer is another, also with two queues, where the choice shows one of them.
      const index = customer.phase === "choosing" ? -1 : props.now.shift.index;
      const same = before?.index === index ? before : undefined;
      const fresh = customer.items.find((item, i) => item.revealed && !same?.seen[i]);
      const lost = searching(customer) !== undefined;
      return {
        index,
        seen: customer.items.map((item) => item.revealed),
        lost,
        price: fresh?.price ?? (lost && !same?.lost ? "?" : same?.price),
      };
    },
  );
  return (
    <>
      <Scanner reading={scanned().price} wide={props.wide} />
      <Show when={stocked()}>
        <Row customer={props.now.shift.customer} wide={props.wide} onTap={props.onTap} />
      </Show>
      <Show when={open()}>
        <Shelf
          customer={props.now.shift.customer}
          wide={props.wide}
          guided={isGuiding(props.now.shift)}
          onShelf={props.onShelf}
        />
      </Show>
    </>
  );
}
