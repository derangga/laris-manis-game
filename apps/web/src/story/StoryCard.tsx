// The card of "Lihat cerita": the title of every scene the child has reached.
import { iconClose } from "@laris/art/screen-icons";
import { createUniqueId } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { Dialog } from "../ui/Dialog";
import { tapGuard } from "../ui/guard";
import { QuietButton } from "../ui/QuietButton";
import type { Scene } from "./list";
// The close button is the stage card's.
import "../map/map.css";
import "./card.css";

export function StoryCard(props: {
  scenes: ReadonlyArray<Scene>;
  scale: number;
  onPick: (scene: Scene) => void;
  onClose: () => void;
}) {
  const press = tapGuard();
  const titleId = createUniqueId();
  // Two columns of more than five titles are too high for a small phone.
  const columns = () => (props.scenes.length > 10 ? 3 : 2);

  return (
    <Dialog
      class={columns() === 3 ? "story-card story-card-wide" : "story-card"}
      labelledBy={titleId}
      scale={props.scale}
      onClose={() => props.onClose()}
    >
      {(close) => (
        <>
          <h2 id={titleId} class="story-card-title">
            {m.story()}
          </h2>
          {/* The columns are read down, then across. */}
          <ol
            class="story-card-list"
            style={{
              "grid-template-rows": `repeat(${Math.ceil(props.scenes.length / columns())}, auto)`,
            }}
          >
            {props.scenes.map((scene) => (
              <li>
                {/* The card stays up while the scene is on its way, so that closing it takes it back. */}
                <QuietButton onClick={press(() => props.onPick(scene))}>
                  {scene.title()}
                </QuietButton>
              </li>
            ))}
          </ol>
          {/* Last in the card, so Tab reaches a scene first. */}
          <button
            type="button"
            class="lm lm-quiet lm-quiet-icon map-card-close"
            aria-label={m.close()}
            onClick={press(close)}
          >
            <Art drawings={[iconClose]} style={{ width: "24px", height: "24px" }} />
          </button>
        </>
      )}
    </Dialog>
  );
}
