// The World 6 belt: the items with their discount, the scanner and the yellow sign (design:
// SouvenirItem, PercentMark, PromoSign).
import { percentMark } from "@laris/art/branch-marks";
import type { Item } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { createMemo, For, onSettled, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { play } from "../../sound/sound";
import { scannerAt } from "../basket/belt";
import "../basket/basket.css";
import "../deal/deal.css";
import { branchArt } from "./art";
import { branchLabel, branchRow, isSolved, newPrice, PERCENT_MARK } from "./belt";
import "./branch.css";
import kotak from "./pictures/kotak.webp";

type Place = ReturnType<typeof branchRow>["places"][number];

// The full boxes, each with its souvenir and its 10, and the loose pieces.
function Group(props: { item: Item; group: NonNullable<Place["group"]> }) {
  return (
    <>
      <For each={props.group.boxes} keyed={false}>
        {(at) => (
          <span class="lm-abs" style={{ left: `${at().x}px`, top: `${at().y}px` }}>
            <img
              class="basket-solid-piece"
              src={kotak}
              alt=""
              style={{
                width: `${props.group.box}px`,
                height: `${(props.group.box * 80) / 78}px`,
              }}
            />
            <span
              class="lm-abs"
              style={{ left: `${props.group.box * 0.22}px`, top: `${props.group.box * 0.42}px` }}
            >
              <branchArt.Piece kind={props.item.kind} width={props.group.box / 2} />
            </span>
            <span class="lm branch-ten">10</span>
          </span>
        )}
      </For>
      <For each={props.group.spots} keyed={false}>
        {(at) => (
          <span class="lm-abs" style={{ left: `${at().x}px`, top: `${at().y}px` }}>
            <branchArt.Piece kind={props.item.kind} width={props.group.piece} />
          </span>
        )}
      </For>
    </>
  );
}

function BranchItem(props: { item: Item; place: Place; solved: boolean; onTap: () => void }) {
  // The old price stays beside the new one.
  const old = () => !!props.item.percent && props.solved && props.item.revealed;
  const price = () => (old() ? newPrice(props.item) : props.item.price);
  return (
    <button
      type="button"
      class="lm lm-belt-item"
      style={{ width: `${props.place.width}px` }}
      aria-label={branchLabel(props.item, props.solved)}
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
        <Show
          when={props.place.group}
          fallback={
            <span
              class="lm-abs"
              style={{ left: `${(props.place.width - props.place.piece) / 2}px` }}
            >
              <branchArt.Piece kind={props.item.kind} width={props.place.piece} />
            </span>
          }
        >
          {(group) => <Group item={props.item} group={group()} />}
        </Show>
        <Show when={props.item.percent}>
          {(percent) => (
            <span
              class="lm-abs deal-half"
              style={{
                width: `${PERCENT_MARK}px`,
                height: `${PERCENT_MARK}px`,
                right: `${props.place.mark}px`,
                top: "-9px",
              }}
            >
              <Art drawings={[percentMark(percent())]} />
            </span>
          )}
        </Show>
      </span>
      <span
        class={[
          "lm-belt-tag",
          { "lm-belt-tag-hidden": !props.item.revealed, "lm-pop": props.item.revealed },
        ]}
      >
        {/* The price of one, so a small picture of one. */}
        <Show when={props.place.group}>
          {(group) => <branchArt.Piece kind={props.item.kind} width={group().tagPiece} />}
        </Show>
        <Show when={old()}>
          <s class="deal-old">{props.item.price}</s>
        </Show>
        <span>{props.item.revealed ? price() : "?"}</span>
      </span>
    </button>
  );
}

// It shows the price on the tag, before any discount.
function Scanner(props: { reading: number | undefined; wide: boolean }) {
  const at = () => scannerAt(props.wide);
  return (
    <div
      class={["basket-scanner branch-scanner", { "basket-tight": !props.wide }]}
      aria-hidden="true"
      style={{ left: `${at().x}px`, scale: `${at().width / 54}` }}
    >
      <branchArt.Scanner state={props.reading === undefined ? "idle" : "right"} />
      <svg viewBox="0 0 54 92">
        <text x="27" y="25.5">
          {props.reading}
        </text>
      </svg>
    </div>
  );
}

// The items of one customer, who arrive together.
function Row(props: { shift: Shift; wide: boolean; onTap: (item: number) => void }) {
  const row = () => branchRow(props.shift.customer.items, props.wide);
  onSettled(() => {
    play("belt");
  });
  return (
    <div class="basket-row" style={{ left: `${row().left}px`, gap: `${row().gap}px` }}>
      <For each={props.shift.customer.items} keyed={false}>
        {(item, i) => (
          <Show when={row().places[i]}>
            {(place) => (
              <BranchItem
                item={item()}
                place={place()}
                solved={isSolved(props.shift.customer, i)}
                onTap={() => props.onTap(i)}
              />
            )}
          </Show>
        )}
      </For>
    </div>
  );
}

export function BranchView(props: {
  now: { readonly shift: Shift; readonly hud: { readonly stocked: boolean } };
  wide: boolean;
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
  const sign = () => {
    const percent = customer().items.find((item) => item.percent)?.percent;
    if (percent) {
      return m.branch_sign({ percent });
    }
    return customer().items.some((item) => item.count) ? m.branch_boxes() : undefined;
  };
  return (
    <>
      {/* First, so that the goods and the scanner stand on it. */}
      {branchArt.Belt && <branchArt.Belt end={scannerAt(props.wide).end} />}
      <Scanner reading={read()?.price} wide={props.wide} />
      <Show when={asking()}>
        <Row shift={props.now.shift} wide={props.wide} onTap={props.onTap} />
        {/* Until the total is right. */}
        <Show when={sign()}>
          {(text) => <p class={["lm deal-promo", { "deal-promo-wide": props.wide }]}>{text()}</p>}
        </Show>
      </Show>
    </>
  );
}
