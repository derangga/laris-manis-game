// Nenek on her cards.
import { nenek } from "@laris/art/nenek";
import { Art } from "../art/Art";
import { asked2d } from "../shift/view";
// Made by design/3d/warung-look-3/scripts/story.py.
import picture from "./nenek.webp";
import { ShutEyes } from "./VillagePicture";

export function Nenek(props: { class: string }) {
  return asked2d ? (
    <Art drawings={[nenek]} class={props.class} />
  ) : (
    <span class={["village-nenek", props.class]}>
      <img src={picture} alt="" />
      <ShutEyes picture="nenek" width={100} height={130} scale={3.6} />
    </span>
  );
}
