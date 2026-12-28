// The village behind the title: a still picture at once, and then the same view in 3D over it.
import { createSignal, onSettled, Show, untrack } from "solid-js";
import { dropSolid, loadTitleSolid, titleSolid } from "../shift/view";
import type { Solid } from "../shift/view";
import type { Screen } from "../ui/screen";
import { sharpOn, smallOnly } from "../ui/sharp";
import { Village } from "../ui/Village";
// Made by design/3d/warung-look-3/scripts/title.mjs.
import large from "./village-large.webp";
import picture from "./village.webp";

const pictureIn = () => globalThis.loaded?.("picture");

export function TitleVillage(props: { screen: Screen }) {
  const ready = untrack(titleSolid);
  const [solid, setSolid] = createSignal(ready);
  let gone = false;
  const load = () =>
    void loadTitleSolid().then((village) => {
      if (!village) {
        globalThis.loaded?.("title");
      } else if (!gone) {
        setSolid(village);
      }
    });
  // At once, as the loading screen waits longest for the model.
  onSettled(() => {
    load();
    return () => (gone = true);
  });
  // The picture stays, and the shifts are 2D.
  const fail = () => {
    setSolid(undefined);
    dropSolid().catch(() => {});
    globalThis.loaded?.("title");
  };

  const sharp = () => sharpOn({ picture, large }, props.screen.view.width * props.screen.scale);
  return (
    <>
      <img
        class="title-picture"
        sizes={sharp().sizes}
        srcset={sharp().srcset}
        src={picture}
        alt=""
        onLoad={pictureIn}
        onError={(event) => {
          smallOnly(event);
          pictureIn();
        }}
      />
      <Show when={solid()} keyed>
        {(solid: Solid) => (
          // No fade under the loading screen, which fades out itself.
          <div class={{ "title-fade": !ready && !globalThis.loaded }}>
            <Village solid={solid} backdrop="title" screen={props.screen} onFail={fail} />
          </div>
        )}
      </Show>
    </>
  );
}
