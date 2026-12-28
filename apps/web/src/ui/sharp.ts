// A still picture as wide as the screen, in two sizes. The browser takes the one that fits the pixels
// of the screen, so a phone does not download the one of a computer. Offline only the small one may be
// there.
import type { JSX } from "@solidjs/web";

export type Sharp = { readonly picture: string; readonly large: string };

// How wide the two are, in pixels, as mapkit.py and storykit.py make them.
const SIZES = { picture: 2532, large: 3376 };

// `width` is of the picture on the screen, in CSS pixels.
export const sharpOn = ({ picture, large }: Sharp, width: number) => ({
  sizes: `${Math.round(width)}px`,
  srcset: `${picture} ${SIZES.picture}w, ${large} ${SIZES.large}w`,
});

// Fetched before it is shown. As wide as the game will be, also while a phone is held upright.
export const preloadSharp = (
  sharp: Sharp,
  width = Math.max(window.innerWidth, window.innerHeight),
) => {
  Object.assign(new Image(), {
    fetchPriority: "low",
    ...sharpOn(sharp, width),
    src: sharp.picture,
  });
};

export const smallOnly: JSX.EventHandler<HTMLImageElement, Event> = (event) =>
  event.currentTarget.removeAttribute("srcset");
