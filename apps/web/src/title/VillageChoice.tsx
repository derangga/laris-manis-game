// The choice of a child in the look of the village: still pictures, and children who breathe and blink.
import { Show } from "solid-js";
import type { Player } from "../save/check";
import { ShutEyes } from "../ui/VillagePicture";
// Made by design/3d/warung-look-3/scripts/story.py.
import bimoChosen from "./bimo-chosen.webp";
import bimoWaiting from "./bimo-waiting.webp";
import card from "./card.webp";
import shop from "./choose.webp";
import talaChosen from "./tala-chosen.webp";
import talaWaiting from "./tala-waiting.webp";

const KIDS = {
  "bimo-waiting": bimoWaiting,
  "bimo-chosen": bimoChosen,
  "tala-waiting": talaWaiting,
  "tala-chosen": talaChosen,
} as const;

export const preloadChoice = () => {
  for (const src of [shop, card, ...Object.values(KIDS)]) {
    Object.assign(new Image(), { fetchPriority: "low", src });
  }
};

export const VillageShop = () => <img class="choose-shop" src={shop} alt="" />;

export function VillageKid(props: { who: Player; chosen: boolean }) {
  return (
    <span class="lm-player-back">
      <img class="choose-back" src={card} alt="" />
      {/* A new picture when chosen, so the child and their eyes start moving together. */}
      <Show when={`${props.who}-${props.chosen ? "chosen" : "waiting"}` as const} keyed>
        {(name: keyof typeof KIDS) => (
          <span class="choose-child lm-breathe">
            <img src={KIDS[name]} alt="" decoding="sync" />
            <ShutEyes picture={name} width={210} height={200} scale={2.5} />
          </span>
        )}
      </Show>
    </span>
  );
}
