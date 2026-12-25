// The price shelf, for the item whose price the scan did not find (design: PriceShelf and
// MinimarketShiftScreen). A wrong tap costs nothing, and after the third Nenek shows the right one.
import { nenek } from "@laris/art/nenek";
import { iconClose } from "@laris/art/screen-icons";
import { pointed } from "@laris/game/basket";
import type { Customer, ShelfAction } from "@laris/game/customer";
import type { ItemKind } from "@laris/game/stages";
import { createUniqueId, For, onSettled, Show } from "solid-js";
import type { Element } from "solid-js";
import { Art } from "../../art/Art";
import { m } from "../../paraglide/messages.js";
import { present } from "../../present";
import { PriceTag } from "../../ui/PriceTag";
import { nameIn } from "./goods";
import { Picture } from "./Picture";

// The second tap of a double tap on the item would land on the shelf.
const GUARD_MS = 400;

// Short enough for the title.
const shortName = (kind: ItemKind) => (kind === "minyak" ? m.short_minyak() : nameIn(kind));

// On the press for a finger, and on a click with no count for a keyboard or a screen reader. Not as
// spread props: Solid's spread would come with the first download.
function Press(props: {
  class: string | Array<string | Record<string, boolean>>;
  label: string;
  onPress: () => void;
  onFinger: () => void;
  ref?: (element: HTMLButtonElement) => void;
  children: Element;
}) {
  return (
    <button
      type="button"
      class={props.class}
      aria-label={props.label}
      ref={(element) => props.ref?.(element)}
      onPointerDown={(event) => {
        if (event.button === 0) {
          event.preventDefault();
          props.onFinger();
        }
      }}
      onClick={(event) => {
        if (event.detail === 0) {
          props.onPress();
        }
      }}
    >
      {props.children}
    </button>
  );
}

export function Shelf(props: {
  customer: Customer;
  wide: boolean;
  // The first customer of 4-4, whom Nenek guides.
  guided: boolean;
  onShelf: (action: ShelfAction) => void;
}) {
  let root!: HTMLDivElement;
  let close!: HTMLButtonElement;
  const titleId = createUniqueId();
  const guideId = createUniqueId();
  const shownAt = performance.now();
  const guarded = (action: () => void) => () => {
    if (performance.now() - shownAt >= GUARD_MS) {
      action();
    }
  };
  const missing = () => present(props.customer.missing, "a missing price");
  const sought = () => shortName(present(props.customer.items[missing().item], "the item").kind);
  const point = () => pointed(props.customer);
  const lost = () => missing().wrong > 0 && point() === undefined;
  // Not beside her words about a wrong tap.
  const asked = () => props.guided && missing().wrong === 0;
  const closeShelf = () => props.onShelf({ kind: "closeShelf" });
  // Tab goes round inside the shelf, and Escape closes it.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeShelf();
    } else if (event.key === "Tab") {
      event.preventDefault();
      const buttons = [...root.querySelectorAll<HTMLElement>("button")];
      const at = buttons.findIndex((button) => button.matches(":focus"));
      buttons.at((at + (event.shiftKey ? -1 : 1)) % buttons.length)?.focus();
    }
  };

  onSettled(() => {
    const scene = present(root.parentElement, "the scene");
    const shift = present(scene.closest<HTMLElement>(".shift"), "the shift");
    // Everything behind it, and the number panel. The pause button stays.
    const behind = [...scene.children, present(scene.nextElementSibling, "the panel")].filter(
      (element) => element !== root && !element.matches(".lm-top"),
    );
    for (const element of behind) {
      element.setAttribute("inert", "");
    }
    // A tap beside it, and the pause button, give the focus back. A dialog keeps its own.
    const hold = () => {
      const at = document.activeElement;
      if (!root.contains(at) && !at?.closest("dialog")) {
        close.focus({ preventScroll: true });
      }
    };
    root.addEventListener("keydown", onKeyDown);
    shift.addEventListener("focusin", hold);
    // Later, or the browser takes the focus from the item that is inert now.
    queueMicrotask(() => close.focus({ preventScroll: true }));
    return () => {
      shift.removeEventListener("focusin", hold);
      for (const element of behind) {
        element.removeAttribute("inert");
      }
      // Back to the item, unless its customer has left.
      const item = scene.querySelector<HTMLElement>("[data-missing]");
      queueMicrotask(() => {
        if (item?.isConnected) {
          item.focus({ preventScroll: true });
        }
      });
    };
  });

  return (
    <div
      ref={(element) => (root = element)}
      class={["basket-shelf", { "basket-wide": props.wide }]}
    >
      <div
        class="lm basket-shelf-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={asked() ? guideId : undefined}
      >
        <div class="basket-shelf-top">
          <h2 id={titleId}>{m.shelf_title({ item: sought() })}</h2>
          <Press
            class="basket-shelf-close"
            label={m.shelf_close()}
            ref={(element) => (close = element)}
            onPress={closeShelf}
            onFinger={guarded(closeShelf)}
          >
            <Art drawings={[iconClose]} />
          </Press>
        </div>
        <div class="basket-shelf-grid">
          <span class="basket-shelf-board" style={{ top: "calc(50% - 44px)" }} />
          <span class="basket-shelf-board" style={{ top: "calc(100% - 44px)" }} />
          <For each={missing().shelf} keyed={false}>
            {(offer, i) => {
              const look = () => props.onShelf({ kind: "lookUp", item: i });
              return (
                <Press
                  class={["basket-shelf-cell", { "basket-shelf-point": point() === i }]}
                  label={m.item_price({ item: nameIn(offer().kind), price: offer().price })}
                  onPress={look}
                  onFinger={guarded(look)}
                >
                  <Picture kind={offer().kind} width={props.wide ? 74 : 56} />
                  <PriceTag price={offer().price} small />
                </Press>
              );
            }}
          </For>
        </div>
        {/* A new element for each wrong tap, so each one is said. */}
        <p class="lm-heard" aria-live="polite">
          <Show when={missing().wrong} keyed>
            {(_times: number) => (
              <span>{lost() ? m.shelf_wrong() : m.shelf_point({ item: sought() })}</span>
            )}
          </Show>
        </p>
      </div>
      <Show when={lost()}>
        <div class="lm lm-abs lm-note basket-lost" aria-hidden="true">
          {m.shelf_wrong()}
          <svg viewBox="0 0 22 16" width="22" height="16">
            <path d="M4 16L16 2L20 16" />
            <path d="M3 16H21" />
          </svg>
        </div>
      </Show>
      <Show when={asked() || point() !== undefined}>
        <div class="basket-nenek" aria-hidden="true">
          <Art drawings={[nenek]} />
        </div>
      </Show>
      <Show when={asked()}>
        <div id={guideId} class="lm lm-abs lm-note basket-here basket-look" aria-hidden="true">
          {m.guide_shelf()}
          <svg viewBox="0 0 22 16" width="22" height="16">
            <path d="M2 0L10 14L18 0" />
            <path d="M1 0H20" />
          </svg>
        </div>
      </Show>
      <Show when={point() !== undefined}>
        <div class="lm lm-abs lm-note basket-here" aria-hidden="true">
          {m.shelf_here()}
          <svg viewBox="0 0 22 16" width="22" height="16">
            <path d="M2 0L10 14L18 0" />
            <path d="M1 0H20" />
          </svg>
        </div>
      </Show>
    </div>
  );
}
