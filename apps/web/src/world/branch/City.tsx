// The name of the city above a stage of World 6.
import { Show } from "solid-js";

// A gold star has the right of the circle, and the next stage a marker on it.
export function City(props: {
  name: string | undefined;
  x: number;
  y: number;
  gold: boolean;
  next: boolean;
}) {
  return (
    <Show when={props.name}>
      <div
        class="map-city"
        style={{
          left: `${props.x + (props.gold ? 10 : -10)}px`,
          top: `${props.y - (props.next ? 77 : 73)}px`,
          transform: `translateX(${props.gold ? -100 : -50}%)`,
        }}
        aria-hidden="true"
      >
        {props.name}
      </div>
    </Show>
  );
}
