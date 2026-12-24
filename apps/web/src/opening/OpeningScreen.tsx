// The story before the choice, as OpeningScreen of the mockup.
import { createSignal, createUniqueId, For, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { Layers } from "../ui/layers";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import { SpeechBubble } from "../ui/SpeechBubble";
import { backdrop, figures } from "./art";
import type { Picture } from "./art";
import "./opening.css";

const PICTURES = [1, 2, 3, 4] as const;
const NEXT: Record<Picture, Picture | null> = { 1: 2, 2: 3, 3: 4, 4: null };
const WORDS = { 1: m.opening_1, 2: m.opening_2, 3: m.opening_3, 4: m.opening_4 };

// Which words start a new line in the mockup, on a wide and on a small phone.
// The numbers are word positions, so a changed opening_* text needs new ones.
const BREAKS: Record<Picture, readonly [ReadonlyArray<number>, ReadonlyArray<number>]> = {
  1: [[2], [2, 6]],
  2: [[3], [3]],
  3: [[4], [3, 7]],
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

// Where Nenek's bubble ends and hangs, on a wide and on a small phone.
const BUBBLE = {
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

export function OpeningScreen(props: { onDone: () => void }) {
  const textId = createUniqueId();
  const [picture, setPicture] = createSignal<Picture>(1);
  let story!: HTMLElement;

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
        const shown = () => figures(picture(), screen().wide);
        const words = () => broken(WORDS[picture()](), BREAKS[picture()][size()]);
        const bubble = () => {
          const number = picture();
          return number === 1 ? undefined : BUBBLE[number][size()];
        };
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
            <Layers
              layers={backdrop(
                picture(),
                { ...screen().view, wide: screen().wide },
                screen().lift,
                screen().base.height,
              )}
            />
            <div
              class="opening-stage"
              aria-hidden="true"
              style={{
                left: `${screen().stageLeft}px`,
                // The road lies on the bottom, and the warung's counter is `lift` higher.
                bottom: `${picture() === 1 ? 0 : screen().lift}px`,
                width: `${screen().base.width}px`,
                height: `${screen().base.height}px`,
              }}
            >
              {/* New layers for each picture, so a body and its eyes start moving together. */}
              <Show when={picture()} keyed>
                <Layers layers={shown().layers} />
              </Show>
              <For each={shown().texts} keyed={false}>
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
              <Show
                when={bubble()}
                fallback={
                  <div
                    class="opening-sign"
                    style={{
                      left: `${screen().wide ? 34 : 20}px`,
                      top: `${screen().wide ? 44 : 40}px`,
                    }}
                  >
                    {words()}
                  </div>
                }
              >
                {(place) => (
                  <div
                    class="lm-narrow opening-bubble"
                    style={{
                      right: `${screen().base.width - place()[0]}px`,
                      top: `${place()[1]}px`,
                    }}
                  >
                    <SpeechBubble speaker="nenek">
                      <span class="opening-said">{words()}</span>
                    </SpeechBubble>
                  </div>
                )}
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
