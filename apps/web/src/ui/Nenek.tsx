// Nenek on her cards.
// Made by design/3d/warung-look-3/scripts/story.py.
import picture from "./nenek.webp";
import { ShutEyes } from "./VillagePicture";

export function Nenek(props: { class: string }) {
  return (
    <span class={["village-nenek", props.class]}>
      <img src={picture} alt="" />
      <ShutEyes name="nenek" width={100} height={130} scale={6} />
    </span>
  );
}
