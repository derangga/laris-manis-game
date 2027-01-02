// The village behind the title: a still picture at once, and then the live village over it.
import { createSignal, onSettled, Show, untrack } from "solid-js";
import type { Player } from "../save/check";
import { loadTitleVillage, titleVillage } from "../shift/view";
import type * as View from "../shift/view";
import type { Screen } from "../ui/screen";
import { sharpOn, smallOnly } from "../ui/sharp";
import { Village } from "../ui/Village";
// Made by design/3d/warung-look-3/scripts/title.mjs.
import large from "./village-large.webp";
import picture from "./village.webp";

const pictureIn = () => globalThis.loaded?.("picture");

export function TitleVillage(props: { child: Player; screen: Screen }) {
  const child = untrack(() => props.child);
  const ready = titleVillage(child);
  const [village, setVillage] = createSignal(ready);
  let gone = false;
  const load = () =>
    void loadTitleVillage(child).then((loaded) => {
      // Whoever took its place tells the loading screen, and without one it leaves after 8 seconds.
      if (gone) {
        return;
      }
      if (loaded) {
        setVillage(loaded);
      } else {
        globalThis.loaded?.("title");
      }
    });
  // At once, as the loading screen waits longest for the model.
  onSettled(() => {
    load();
    return () => (gone = true);
  });
  // The picture stays.
  const fail = () => {
    setVillage(undefined);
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
      <Show when={village()} keyed>
        {(shown: View.Village) => (
          // No fade under the loading screen, which fades out itself.
          <div class={{ "title-fade": !ready && !globalThis.loaded }}>
            <Village village={shown} backdrop="title" screen={props.screen} onFail={fail} />
          </div>
        )}
      </Show>
    </>
  );
}
