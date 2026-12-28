// The choice of a child in the look of the village: still pictures, and children who breathe and blink.
import { Show } from "solid-js";
import type { Player } from "../save/check";
import type { Screen } from "../ui/screen";
import { preloadSharp, sharpOn, smallOnly } from "../ui/sharp";
import { ShutEyes } from "../ui/VillagePicture";
// Made by design/3d/warung-look-3/scripts/story.py.
import bimoChosen from "./bimo-chosen.webp";
import bimoWaiting from "./bimo-waiting.webp";
import card from "./card.webp";
import large from "./choose-large.webp";
import picture from "./choose.webp";
import talaChosen from "./tala-chosen.webp";
import talaWaiting from "./tala-waiting.webp";

const SHOP = { picture, large };
const KIDS = {
  "bimo-waiting": bimoWaiting,
  "bimo-chosen": bimoChosen,
  "tala-waiting": talaWaiting,
  "tala-chosen": talaChosen,
} as const;

export const preloadChoice = () => {
  preloadSharp(SHOP);
  for (const src of [card, ...Object.values(KIDS)]) {
    Object.assign(new Image(), { fetchPriority: "low", src });
  }
};

export function VillageShop(props: { screen: Screen }) {
  const sharp = () => sharpOn(SHOP, props.screen.view.width * props.screen.scale);
  return (
    <img
      class="choose-shop"
      sizes={sharp().sizes}
      srcset={sharp().srcset}
      src={picture}
      alt=""
      onError={smallOnly}
    />
  );
}

export function VillageKid(props: { who: Player; chosen: boolean }) {
  return (
    <span class="lm-player-back">
      <img class="choose-back" src={card} alt="" />
      {/* A new picture when chosen, so the child and their eyes start moving together. */}
      <Show when={`${props.who}-${props.chosen ? "chosen" : "waiting"}` as const} keyed>
        {(name: keyof typeof KIDS) => (
          <span class="choose-child lm-breathe">
            <img src={KIDS[name]} alt="" decoding="sync" />
            <ShutEyes name={name} width={210} height={200} scale={4.5} />
          </span>
        )}
      </Show>
    </span>
  );
}
