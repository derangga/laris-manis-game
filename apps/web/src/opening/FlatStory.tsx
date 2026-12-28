// The pictures of the story in 2D, for `?look=2d`. In its own file, so that nobody else downloads it.
import { Show } from "solid-js";
import { Layers } from "../ui/layers";
import type { Screen } from "../ui/screen";
import { backdrop, figures } from "./art";
import type { Picture } from "./art";
import { Texts } from "./sum";

export function FlatStory(props: { picture: Picture; screen: Screen; thinks: boolean }) {
  const screen = () => props.screen;
  const shown = () => figures(props.picture, screen().wide, props.thinks);
  return (
    <>
      <Layers
        layers={backdrop(
          props.picture,
          { ...screen().view, wide: screen().wide },
          screen().lift,
          screen().base.height,
        )}
      />
      <div
        class="opening-stage"
        style={{
          left: `${screen().stageLeft}px`,
          // The road lies on the bottom, and the warung's counter is `lift` higher.
          bottom: `${props.picture === 1 ? 0 : screen().lift}px`,
          width: `${screen().base.width}px`,
          height: `${screen().base.height}px`,
        }}
      >
        {/* New layers for each picture, so a body and its eyes start moving together. */}
        <Show when={props.picture} keyed>
          <Layers layers={shown().layers} />
        </Show>
        <Texts texts={shown().texts} />
      </div>
    </>
  );
}
