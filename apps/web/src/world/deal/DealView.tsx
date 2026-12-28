// The World 5 belt: the items with their discount, the scanner and the yellow sale sign (design:
// DealItem, PromoSign). BeltView is not used: it brings the price shelf with it.
import { halfMark } from "@laris/art/hypermarket-marks";
import type { Item } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { createMemo, For, onSettled, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import type { Layout } from "../../shift/layout";
import { play } from "../../sound/sound";
import { scannerAt } from "../basket/belt";
import "../basket/basket.css";
import { dealArt } from "./art";
import { dealRow, itemMark, RIBBON, scannerMark } from "./belt";
import { dealLabel, isMarked, isSolved } from "./labels";
import { Rush } from "./Rush";
import { ShopClock } from "./ShopClock";
import "./deal.css";

type Place = ReturnType<typeof dealRow>["places"][number];

function HalfMark(props: { size: number; style: Record<string, string> }) {
  return (
    <span
      class="lm-abs deal-half"
      style={{ width: `${props.size}px`, height: `${props.size}px`, ...props.style }}
    >
      <Art drawings={[halfMark]} />
    </span>
  );
}

function DealItem(props: { item: Item; place: Place; solved: boolean; onTap: () => void }) {
  const bundle = () => props.item.count !== undefined;
  const half = () => props.item.deal === "half";
  const price = () => (old() ? props.item.price / 2 : props.item.price);
  // The old price stays beside the new one.
  const old = () => half() && props.solved && props.item.revealed;
  return (
    <button
      type="button"
      class="lm lm-belt-item"
      style={{ width: `${props.place.width}px` }}
      aria-label={dealLabel(props.item, props.solved)}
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
        class={["lm-belt-art", { "lm-belt-slide": props.item.revealed }]}
        style={{
          width: `${props.place.width}px`,
          height: `${props.place.height}px`,
          "--slide": `${props.place.slide}px`,
        }}
      >
        <span class="lm-pool" />
        <Show when={bundle()}>
          <dealArt.Wrap width={props.place.width} height={props.place.height} />
        </Show>
        <For each={props.place.spots} keyed={false}>
          {(spot) => (
            <span class="lm-abs" style={{ left: `${spot().x}px`, top: `${spot().y}px` }}>
              <dealArt.Piece kind={props.item.kind} width={props.place.piece} />
              <Show when={props.solved && spot().ribbon !== undefined}>
                <span
                  class="deal-free"
                  style={{
                    width: `${RIBBON.width}px`,
                    "margin-left": `${-RIBBON.width / 2}px`,
                    bottom: `${spot().ribbon}px`,
                  }}
                >
                  {m.deal_ribbon()}
                </span>
              </Show>
            </span>
          )}
        </For>
        <Show when={half()}>
          <HalfMark
            size={itemMark(props.place).size}
            style={{
              right: `${itemMark(props.place).right}px`,
              top: `${itemMark(props.place).top}px`,
            }}
          />
        </Show>
      </span>
      <span
        class={[
          "lm-belt-tag",
          { "lm-belt-tag-hidden": !props.item.revealed, "lm-pop": props.item.revealed },
        ]}
      >
        <Show when={bundle()}>
          <dealArt.Piece kind={props.item.kind} width={25} />
        </Show>
        <Show when={old()}>
          <s class="deal-old">{props.item.price}</s>
        </Show>
        <span>{props.item.revealed ? price() : "?"}</span>
      </span>
    </button>
  );
}

// The scanner always shows the old price, with the mark while the half is not worked out.
function Scanner(props: { reading: number | undefined; half: boolean; wide: boolean }) {
  const at = () => scannerAt(props.wide);
  return (
    <>
      <div
        class={["basket-scanner", { "basket-tight": !props.wide }]}
        aria-hidden="true"
        style={{ left: `${at().x}px`, scale: `${at().width / 54}` }}
      >
        <dealArt.Scanner state={props.reading === undefined ? "idle" : "right"} />
        <svg viewBox="0 0 54 92">
          <text x="27" y="25.5">
            {props.reading}
          </text>
        </svg>
      </div>
      <Show when={props.half}>
        <HalfMark
          size={scannerMark(props.wide).size}
          style={{
            left: `${scannerMark(props.wide).left}px`,
            bottom: `${scannerMark(props.wide).bottom}px`,
          }}
        />
      </Show>
    </>
  );
}

// The items of one customer, who arrive together.
function Row(props: { shift: Shift; wide: boolean; onTap: (item: number) => void }) {
  const row = () => dealRow(props.shift.customer.items, props.wide);
  onSettled(() => {
    play("belt");
  });
  return (
    <div class="basket-row" style={{ left: `${row().left}px`, gap: `${row().gap}px` }}>
      <For each={props.shift.customer.items} keyed={false}>
        {(item, i) => (
          <Show when={row().places[i]}>
            {(place) => (
              <DealItem
                item={item()}
                place={place()}
                solved={isMarked(props.shift)}
                onTap={() => props.onTap(i)}
              />
            )}
          </Show>
        )}
      </For>
    </div>
  );
}

export function DealView(props: {
  now: {
    readonly shift: Shift;
    readonly hud: { readonly stocked: boolean; readonly clock: string | null };
  };
  wide: boolean;
  layout: Layout;
  onTap: (item: number) => void;
}) {
  const customer = () => props.now.shift.customer;
  const asking = () => customer().phase === "asking" && props.now.hud.stocked;
  // The item scanned last, of this customer.
  const scanned = createMemo(
    (before?: { index: number; seen: ReadonlyArray<boolean>; item: number | undefined }) => {
      const { index } = props.now.shift;
      const same = before?.index === index ? before : undefined;
      const fresh = customer().items.findIndex((item, i) => item.revealed && !same?.seen[i]);
      return {
        index,
        seen: customer().items.map((item) => item.revealed),
        item: fresh < 0 ? same?.item : fresh,
      };
    },
  );
  const read = () => {
    const { item } = scanned();
    return item === undefined ? undefined : customer().items[item];
  };
  const end = () => scannerAt(props.wide).end;
  return (
    <>
      {/* First, so that the goods and the scanner stand on it. */}
      {dealArt.Belt && <dealArt.Belt end={end()} />}
      <Rush shift={props.now.shift} layout={props.layout} stocked={props.now.hud.stocked} />
      {/* A screen never changes its stage. */}
      <Show when={props.now.shift.stage === "5-4"}>
        <ShopClock shift={props.now.shift} left={props.now.hud.clock} />
      </Show>
      <Scanner
        reading={read()?.price}
        // Not once one gave up: nobody is working it out then.
        half={customer().phase === "asking" && !isSolved(customer()) && read()?.deal === "half"}
        wide={props.wide}
      />
      <Show when={asking()}>
        <Row shift={props.now.shift} wide={props.wide} onTap={props.onTap} />
        {/* Until the total is right: it says which rule to use. */}
        <p class={["lm deal-promo", { "deal-promo-wide": props.wide }]}>
          {customer().items[0]?.deal === "free" ? m.deal_sign_free() : m.deal_sign_half()}
        </p>
      </Show>
    </>
  );
}
