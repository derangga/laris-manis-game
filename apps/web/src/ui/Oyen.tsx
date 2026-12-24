// The cat, who sits on the counter of the screens around the shift.
import { oyenBody, oyenEyes, oyenPool, oyenTail } from "@laris/art/oyen";
import { at, Layers } from "./layers";
import type { Layer } from "./layers";

// His 118 x 118 box at (left, top), `width` wide. parts.css wags the tail and blinks the eyes.
export function oyenLayers(left: number, top: number, width: number): Array<Layer> {
  const scale = width / 118;
  const [x, y] = oyenTail.box;
  return [
    at([oyenPool], left, top, scale),
    {
      ...at([oyenTail], left, top, scale),
      class: "tail",
      origin: `${(104 - x) * scale}px ${(104 - y) * scale}px`,
    },
    at([oyenBody], left, top, scale),
    { ...at([oyenEyes], left, top, scale), class: "blink" },
  ];
}

export function Oyen(props: { width: number }) {
  return (
    <div style={{ position: "relative", width: `${props.width}px`, height: `${props.width}px` }}>
      <Layers layers={oyenLayers(0, 0, props.width)} />
    </div>
  );
}
