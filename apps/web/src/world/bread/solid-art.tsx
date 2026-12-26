// The bread of the 3D look: pictures rendered in Blender with the village shader (bakerygoods.py).
import type { BreadArt } from "./art";
import bolu from "./pictures/bolu.webp";
import boxClosed from "./pictures/box-closed.webp";
import boxOpen from "./pictures/box-open.webp";
import box from "./pictures/box.webp";
import cokelat from "./pictures/cokelat.webp";
import donat from "./pictures/donat.webp";
import plate from "./pictures/plate.webp";
import sus from "./pictures/sus.webp";
import tawar from "./pictures/tawar.webp";
import tray from "./pictures/tray.webp";
import { present } from "../../present";

export const PICTURES = { sus, donat, cokelat, tawar, bolu, plate, tray, box, boxClosed, boxOpen };

const breads = { sus, donat, cokelat, tawar, bolu };
const isBread = (kind: string): kind is keyof typeof breads => kind in breads;

// A picture whose corners keep their shape at any size. `slice` is in pixels of the picture, and
// `width` what that takes on the page.
const framed = (src: string, slice: string, width: string) => ({
  "border-style": "solid",
  "border-width": "0",
  "border-image": `url("${src}") ${slice} fill / ${width} stretch`,
});

export const solidBreadArt: BreadArt = {
  Piece: (props) => (
    <img
      class="bread-piece"
      src={present(
        isBread(props.kind) ? breads[props.kind] : undefined,
        `a picture of ${props.kind}`,
      )}
      alt=""
      draggable={false}
      style={{ width: `${props.width}px` }}
    />
  ),
  // As wide as its group, and as high as the flat one with its edge (bread.css).
  Plate: (props) => (
    <span
      class="pack-art"
      style={{
        top: "auto",
        right: 0,
        bottom: "-4px",
        height: `${props.height + 4}px`,
        ...framed(plate, "24", "12px"),
      }}
    />
  ),
  OpenBox: (props) => (
    <img
      class="pack-art"
      src={boxOpen}
      alt=""
      draggable={false}
      style={{ width: `${props.width}px`, height: `${props.height}px` }}
    />
  ),
  // The ends keep their shape, and the places for the pieces stretch with the box.
  Box: (props) => (
    <span
      class="pack-art"
      style={{
        width: `${props.width}px`,
        height: "60px",
        ...framed(props.closed ? boxClosed : box, "0 20", "0 8px"),
      }}
    />
  ),
  // Its frame reaches past the tray, as the drawing's does (.pack-tin).
  Tray: (props) => (
    <span
      class="pack-tin"
      style={{
        width: `${props.width + 22}px`,
        height: "59px",
        ...framed(tray, "0 66 0 42", "0 22px 0 14px"),
      }}
    />
  ),
};
