// The sum that Nenek does in her head, in a bubble. It is the same in 2D and in the village.
import { egg } from "@laris/art/goods";
import { candy, thoughtBubble } from "@laris/art/opening";
import { For } from "solid-js";
import { at } from "../ui/layers";
import type { Layer } from "../ui/layers";

// What a screen writes to the DOM on top of the art, centered on `x`.
export type Text = {
  readonly text: string;
  readonly x: number;
  readonly top: number;
  readonly size: number;
};

export type Scene = { layers: Array<Layer>; texts: Array<Text> };

// Nenek's sum with its bubble's top left at (left, top), as ThoughtBubble of the mockup.
export function sum(left: number, top: number, small: boolean): Scene {
  const [icon, size] = small ? [28, 24] : [34, 30];
  const [eggX, eggY, candyX, candyY, ...centers] = small
    ? [16, 15, 90, 20, 55, 75.7, 129, 149.3, 175.6]
    : [21, 16, 110.1, 22.2, 67.7, 92.8, 156.6, 181.3, 210.6];
  // Where the mockup's 62 x 70 view of the egg and 78 wide view of the candy start.
  const eggScale = icon / 70;
  const candyScale = icon / 78;
  return {
    layers: [
      at([thoughtBubble(small)], left, top),
      at(
        [egg],
        left + eggX + (icon - 62 * eggScale) / 2 - 8 * eggScale,
        top + eggY - 8 * eggScale,
        eggScale,
      ),
      at([candy], left + candyX, top + candyY - 6 * candyScale, candyScale),
    ],
    texts: centers.map((center, i) => ({
      text: "3+2=5".charAt(i),
      x: left + center,
      top: top + (small ? 12 : 16),
      size: i % 2 ? 24 : size,
    })),
  };
}

export function Texts(props: { texts: ReadonlyArray<Text> }) {
  return (
    <For each={props.texts} keyed={false}>
      {(text) => (
        <span
          class="opening-sum"
          style={{
            left: `${text().x}px`,
            top: `${text().top}px`,
            "font-size": `${text().size}px`,
          }}
        >
          {text().text}
        </span>
      )}
    </For>
  );
}
