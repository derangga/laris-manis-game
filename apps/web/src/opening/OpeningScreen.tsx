// The story before the choice, as OpeningScreen of the mockup.
import { createSignal, createUniqueId, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import type { Screen } from "../ui/screen";
import { SpeechBubble } from "../ui/SpeechBubble";
import { placeIn } from "../ui/VillagePicture";
import type { Picture } from "./art";
import type * as Flat from "./FlatStory";
import { preloadStory, VillageStory } from "./VillageStory";
import "./opening.css";

// Asked for before the story is, by a child who will see it.
export const preload = () => {
  if (!asked2d) {
    preloadStory();
  }
};

const PICTURES = [1, 2, 3, 4] as const;
const NEXT: Record<Picture, Picture | null> = { 1: 2, 2: 3, 3: 4, 4: null };
const WORDS = { 1: m.opening_1, 2: m.opening_2, 3: m.opening_3, 4: m.opening_4 };

// Which words start a new line in the mockup, on a wide and on a small phone.
// The numbers are word positions, so a changed opening_* text needs new ones.
const BREAKS: Record<Picture, readonly [ReadonlyArray<number>, ReadonlyArray<number>]> = {
  1: [[3], [3, 7]],
  2: [[3], [3]],
  3: [
    [3, 6],
    [3, 6],
  ],
  4: [[4], [2, 5]],
};
// What stands before the word at `i`.
function gap(i: number, starts: ReadonlyArray<number>) {
  if (i === 0) {
    return "";
  }
  return starts.includes(i) ? "\n" : " ";
}
const broken = (text: string, starts: ReadonlyArray<number>) =>
  text
    .split(" ")
    .map((word, i) => gap(i, starts) + word)
    .join("");

// Where Nenek's bubble ends and hangs in 2D, on a wide and on a small phone.
const FLAT_BUBBLE = {
  2: [
    [566, 42],
    [440, 40],
  ],
  3: [
    [404, 62],
    [318, 44],
  ],
  4: [
    [356, 54],
    [266, 40],
  ],
} as const;
// Where it ends and stands in the pictures of the village.
const BUBBLE = { 2: [622, 268], 3: [478, 272], 4: [352, 318] } as const;

// The place of the words on the whole screen: a sign without a speaker, and then Nenek's bubble.
function wordsPlace(picture: Picture, screen: Screen) {
  const { wide, view, base, stageLeft, lift } = screen;
  if (picture === 1) {
    const top = wide ? 44 : 40;
    return asked2d
      ? { left: `${stageLeft + (wide ? 34 : 20)}px`, top: `${view.height - base.height + top}px` }
      : { left: `${wide ? 34 : 20}px`, bottom: `${placeIn(screen, 0, 312).bottom}px` };
  }
  if (asked2d) {
    const [end, top] = FLAT_BUBBLE[picture][wide ? 0 : 1];
    return {
      right: `${view.width - stageLeft - end}px`,
      top: `${view.height - lift - base.height + top}px`,
    };
  }
  const [end, over] = BUBBLE[picture];
  const { left, bottom } = placeIn(screen, end, over);
  return { right: `${view.width - left}px`, bottom: `${bottom}px` };
}

export function OpeningScreen(props: { onDone: () => void }) {
  const textId = createUniqueId();
  const [picture, setPicture] = createSignal<Picture>(1);
  let story!: HTMLElement;

  const [flat, setFlat] = createSignal<typeof Flat>();
  if (asked2d) {
    void import("./FlatStory").then(setFlat, () => {});
  }

  // One guard for each picture, so a double tap does not skip one that nobody saw.
  let guard = tapGuard();
  const next = () => {
    const after = NEXT[picture()];
    if (!after) {
      return props.onDone();
    }
    guard = tapGuard();
    setPicture(after);
  };

  onSettled(() => story.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const size = () => (screen().wide ? 0 : 1);
        const words = () => broken(WORDS[picture()](), BREAKS[picture()][size()]);
        return (
          <section
            class="opening"
            tabindex="-1"
            aria-labelledby={textId}
            ref={(element) => (story = element)}
          >
            {/* The words for a screen reader, who hears each new picture from here. */}
            <p id={textId} class="lm-heard" aria-live="polite">
              {WORDS[picture()]()}
            </p>
            <div class="opening-pictures" aria-hidden="true">
              {asked2d ? (
                <Show when={flat()} keyed>
                  {({ FlatStory }: typeof Flat) => (
                    <FlatStory picture={picture()} screen={screen()} />
                  )}
                </Show>
              ) : (
                <VillageStory picture={picture()} screen={screen()} />
              )}
              <Show
                when={picture() > 1}
                fallback={
                  <div class="opening-sign" style={wordsPlace(picture(), screen())}>
                    {words()}
                  </div>
                }
              >
                <div class="lm-narrow opening-bubble" style={wordsPlace(picture(), screen())}>
                  <SpeechBubble speaker="nenek">
                    <span class="opening-said">{words()}</span>
                  </SpeechBubble>
                </div>
              </Show>
            </div>
            {/* Not live: it names the dots, and the words above are all that is announced. */}
            <div
              class="opening-dots"
              role="img"
              aria-label={m.picture_count({ number: picture() })}
            >
              {PICTURES.map((number) => (
                <span class={{ "opening-dot-on": number <= picture() }} />
              ))}
            </div>
            <div class="opening-buttons">
              <Show when={picture() < 4}>
                <QuietButton onClick={() => guard(props.onDone)()}>{m.skip()}</QuietButton>
              </Show>
              <button type="button" class="lm lm-button" onClick={() => guard(next)()}>
                {m.next()}
              </button>
            </div>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
