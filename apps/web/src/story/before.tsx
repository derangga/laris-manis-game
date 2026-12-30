// The scene told before a world's map or a shift, and the ending after 6-4. Loaded only with
// import(), and the scene itself comes through the set of its world, so that the worker keeps it with
// that world.
import type { StageId } from "@laris/game/stages";
import { onSettled } from "solid-js";
import type { Component } from "solid-js";
import { StoryScreen } from "../opening/StoryScreen";
import type { Scene } from "../opening/StoryScreen";
import { save } from "../save/app";
import { due } from "./due";

// Another scene is one file as market.tsx, and its place in `scenes` of the set of its world.
export type Story = Scene<number> & {
  // Kept in the save once seen, so it never changes.
  readonly name: string;
  // Its own sounds, as it comes up. Only `storyAgain` plays them. Without them the music before it
  // goes on.
  readonly sounds?: () => void;
};

export async function storyBefore(
  stage: StageId,
  load: () => Promise<{ readonly story: Story }>,
): Promise<Component<{ onDone: () => void }> | undefined> {
  const { story } = await load();
  if (!due(story.name, stage, save.latest())) {
    return undefined;
  }
  return (props) => (
    <StoryScreen
      scene={story}
      onDone={() => {
        save.seeScene(story.name);
        props.onDone();
      }}
    />
  );
}

// The same scene from "Lihat cerita": told whether it is due or not, and not saved.
export async function storyAgain(
  load: () => Promise<{ readonly story: Story }>,
): Promise<Component<{ onDone: () => void }>> {
  const { story } = await load();
  return (props) => {
    onSettled(() => story.sounds?.());
    return <StoryScreen scene={story} onDone={props.onDone} />;
  };
}
