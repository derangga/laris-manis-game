// Plays a scene, line by line, over its pictures. The opening is one, so the classes have its name.
import type { JSX } from "@solidjs/web";
import { createSignal, createUniqueId, onSettled, Show } from "solid-js";
import type { Component } from "solid-js";
import { m } from "../paraglide/messages.js";
import { present } from "../present";
import { QuietButton } from "../ui/QuietButton";
import { ScaledScreen } from "../ui/ScaledScreen";
import type { Screen } from "../ui/screen";
import { SpeechBubble } from "../ui/SpeechBubble";
import type { Speaker } from "../ui/SpeechBubble";
import { storySteps } from "./steps";
import "./opening.css";

export type Line<Picture> = {
  readonly text: () => string;
  // Which words start a new line on the screen, on a wide and on a small phone. The numbers are word
  // positions, so a changed text needs new ones.
  readonly breaks: readonly [ReadonlyArray<number>, ReadonlyArray<number>];
  readonly picture: Picture;
  // Nobody says it: the words are a sign.
  readonly who?: Speaker;
  // Where the bubble points, if not the usual way of who speaks.
  readonly tail?: "left" | "right";
  // Where the sign or the bubble is on the whole screen.
  readonly place: (screen: Screen) => JSX.CSSProperties;
};

export type Scene<Picture> = {
  readonly lines: ReadonlyArray<Line<Picture>>;
  // Stays for the whole scene, so a picture that two lines share does not start again.
  // `at` is the line, counted from 0, and `who` says it.
  readonly pictures: Component<{ picture: Picture; screen: Screen; at: number; who?: Speaker }>;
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

export function StoryScreen<Picture>(props: { scene: Scene<Picture>; onDone: () => void }) {
  const textId = createUniqueId();
  const [at, setAt] = createSignal(0);
  const line = () => present(props.scene.lines[at()], "a line");
  let story!: HTMLElement;

  const { next, skip } = storySteps(props.scene.lines.length, setAt, () => props.onDone());

  onSettled(() => story.focus({ preventScroll: true }));

  return (
    <ScaledScreen>
      {(screen) => {
        const words = () => broken(line().text(), line().breaks[screen().wide ? 0 : 1]);
        return (
          <section
            class="opening"
            tabindex="-1"
            aria-labelledby={textId}
            ref={(element) => (story = element)}
          >
            {/* The words for a screen reader, who hears each new line from here. */}
            <p id={textId} class="lm-heard" aria-live="polite">
              {/* A new element for each line, or a line with the words of the one before is silent. */}
              <Show when={at() + 1} keyed>
                {(_: number) => <span>{line().text()}</span>}
              </Show>
            </p>
            <div class="opening-pictures" aria-hidden="true">
              <props.scene.pictures
                picture={line().picture}
                screen={screen()}
                at={at()}
                who={line().who}
              />
              <Show
                when={line().who}
                fallback={
                  <div class="opening-sign" style={line().place(screen())}>
                    {words()}
                  </div>
                }
              >
                <div class="lm-narrow opening-bubble" style={line().place(screen())}>
                  <SpeechBubble speaker={line().who} tail={line().tail}>
                    <span class="opening-said">{words()}</span>
                  </SpeechBubble>
                </div>
              </Show>
            </div>
            {/* Not live: it names the dots, and the words above are all that is announced. */}
            <div
              class="opening-dots"
              role="img"
              aria-label={m.picture_count({ number: at() + 1, count: props.scene.lines.length })}
            >
              {props.scene.lines.map((_, i) => (
                <span class={{ "opening-dot-on": i <= at() }} />
              ))}
            </div>
            <div class="opening-buttons">
              <Show when={at() < props.scene.lines.length - 1}>
                <QuietButton onClick={skip}>{m.skip()}</QuietButton>
              </Show>
              <button type="button" class="lm lm-button" onClick={next}>
                {m.next()}
              </button>
            </div>
          </section>
        );
      }}
    </ScaledScreen>
  );
}
