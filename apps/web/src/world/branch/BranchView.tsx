// The World 6 belt: the items with their discount or price in shells, the scanner and the yellow sign
// (design: SouvenirItem, PercentMark, PromoSign).
import { percentMark, shell } from "@laris/art/branch-marks";
import type { Item } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { createMemo, For, onSettled, Show } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { play } from "../../sound/sound";
import { scannerAt } from "../basket/belt";
import { Cash } from "../change/ChangeView";
import "../basket/basket.css";
import "../deal/deal.css";
import { branchArt, BranchPiece } from "./art";
import {
  beltPrice,
  branchLabel,
  branchRow,
  isSolved,
  newPrice,
  PERCENT_MARK,
  screenPrice,
} from "./belt";
import "./branch.css";
import kotak from "./pictures/kotak.webp";

type Place = ReturnType<typeof branchRow>["places"][number];

// The full boxes, each with its souvenir and its 10, and the loose pieces.
function Group(props: { item: Item; stage: StageId; group: NonNullable<Place["group"]> }) {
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
              <BranchPiece kind={props.item.kind} stage={props.stage} width={props.group.box / 2} />
            </span>
            <span class="lm branch-ten">10</span>
          </span>
        )}
      </For>
      <For each={props.group.spots} keyed={false}>
        {(at) => (
          <span class="lm-abs" style={{ left: `${at().x}px`, top: `${at().y}px` }}>
            <BranchPiece kind={props.item.kind} stage={props.stage} width={props.group.piece} />
          </span>
        )}
      </For>
    </>
  );
}

function BranchItem(props: {
  item: Item;
  stage: StageId;
  place: Place;
  solved: boolean;
  onTap: () => void;
}) {
  // The old price stays beside the new one.
  const old = () => !!props.item.percent && props.solved && props.item.revealed;
  const price = () => (old() ? newPrice(props.item) : beltPrice(props.item, props.solved));
  const shelled = () => props.item.revealed && !!props.item.shells && !props.solved;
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
              <BranchPiece kind={props.item.kind} stage={props.stage} width={props.place.piece} />
            </span>
          }
        >
          {(group) => (
            <>
              {/* A tray holds a few pieces that have no box (design: lm-belt-wrap). */}
              <Show when={!group().boxes.length}>
                <span class="branch-wrap" />
              </Show>
              <span class="lm-abs" style={{ left: `${(props.place.width - group().width) / 2}px` }}>
                <Group item={props.item} stage={props.stage} group={group()} />
              </span>
            </>
          )}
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
          {
            "lm-belt-tag-hidden": !props.item.revealed,
            "lm-pop": props.item.revealed,
            "branch-sand": shelled(),
          },
        ]}
      >
        {/* The price of one, so a small picture of one. */}
        <Show when={props.place.group}>
          {(group) => (
            <BranchPiece kind={props.item.kind} stage={props.stage} width={group().tagPiece} />
          )}
        </Show>
        <Show when={old()}>
          <s class="deal-old">{props.item.price}</s>
        </Show>
        <span class="branch-price">{props.item.revealed ? price() : "?"}</span>
        <Show when={shelled()}>
          <Art drawings={[shell]} class="branch-shell" />
        </Show>
      </span>
    </button>
  );
}

// What 5 shells are worth, in a coin of the drawer (design: lm-promo-shell).
function Rate() {
  return (
    <span class="branch-rate" role="img" aria-label={m.branch_rate()}>
      <Cash value={1} width={23} />
      <span>=</span>
      <span class="branch-five">5</span>
      <Art drawings={[shell]} class="branch-shell" />
    </span>
  );
}

// It shows the price on the tag, before any discount.
function Scanner(props: { scanned: boolean; reading: number | undefined; wide: boolean }) {
  const at = () => scannerAt(props.wide);
  return (
    <div
      class={["basket-scanner branch-scanner", { "basket-tight": !props.wide }]}
      aria-hidden="true"
      style={{ left: `${at().x}px`, scale: `${at().width / 54}` }}
    >
      <branchArt.Scanner state={props.scanned ? "right" : "idle"} />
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
                stage={props.shift.stage}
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
  const reading = () => {
    const { item } = scanned();
    if (item === undefined) {
      return undefined;
    }
    const read = customer().items[item];
    return read && screenPrice(read, isSolved(customer(), item));
  };
  const inShells = () => customer().items.some((item) => item.shells);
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
      <Scanner scanned={scanned().item !== undefined} reading={reading()} wide={props.wide} />
      <Show when={asking()}>
        <Row shift={props.now.shift} wide={props.wide} onTap={props.onTap} />
        {/* Until the total is right. */}
        <Show when={inShells() || sign()}>
          <p class={["lm deal-promo", { "deal-promo-wide": props.wide }]}>
            <Show when={inShells()} fallback={sign()}>
              <Rate />
            </Show>
          </p>
        </Show>
      </Show>
    </>
  );
}
