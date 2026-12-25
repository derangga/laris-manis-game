// The village behind the title: a still picture at once, and then the same view in 3D over it.
import { createSignal, onSettled, Show, untrack } from "solid-js";
import { dropSolid, loadTitleSolid, titleSolid } from "../shift/view";
import type { Solid } from "../shift/view";
import type { Screen } from "../ui/screen";
import { Village } from "../ui/Village";
// Made by design/3d/warung-look-3/scripts/title.mjs.
import picture from "./village.webp";

export function TitleVillage(props: { screen: Screen }) {
  const ready = untrack(titleSolid);
  const [solid, setSolid] = createSignal(ready);
  let gone = false;
  onSettled(() => () => (gone = true));

  // After the picture, so that the picture does not wait for the model. A child who taps Main sooner
  // gets the model during the story.
  const load = () =>
    void loadTitleSolid().then((loaded) => {
      if (loaded && !gone) {
        setSolid(loaded);
      }
    });
  // The picture stays, and the shifts are 2D.
  const fail = () => {
    setSolid(undefined);
    dropSolid().catch(() => {});
  };

  return (
    <>
      <img class="title-picture" src={picture} alt="" onLoad={load} onError={load} />
      <Show when={solid()} keyed>
        {(solid: Solid) => (
          <div class={{ "title-fade": !ready }}>
            <Village solid={solid} backdrop="title" screen={props.screen} onFail={fail} />
          </div>
        )}
      </Show>
    </>
  );
}
