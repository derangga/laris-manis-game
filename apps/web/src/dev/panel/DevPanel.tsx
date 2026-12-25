// The dev panel: a small card that the backtick key opens over any screen. It lives in its own root,
// so it does not touch the game under it.
import { render } from "@solidjs/web";
import { createSignal, For, onSettled } from "solid-js";
import { outcomeFor } from "../outcomes";
import { offer, offers } from "./hooks";

const CSS = `
  .dev-panel { position: fixed; inset: 64px auto auto 8px; margin: 0; padding: 8px; width: 220px;
    border: 2px solid #111; border-radius: 8px; background: #fff; color: #111;
    font: 13px/1.4 system-ui, sans-serif; text-align: left; }
  .dev-panel div { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
  .dev-panel button { min-height: 28px; padding: 0 8px; border: 1px solid #111; border-radius: 4px;
    background: #eee; color: #111; font: inherit; cursor: pointer; }
  .dev-panel button:disabled { opacity: 0.4; cursor: default; }
`;

function Panel() {
  const [fps, setFps] = createSignal<number>();
  onSettled(() => {
    let frames = 0;
    let since = performance.now();
    let request = requestAnimationFrame(function frame(time) {
      request = requestAnimationFrame(frame);
      frames++;
      if (time - since < 500) {
        return;
      }
      setFps(Math.round((frames * 1000) / (time - since)));
      frames = 0;
      since = time;
    });
    return () => cancelAnimationFrame(request);
  });

  return (
    <>
      <style>{CSS}</style>
      <b>Dev panel</b>
      <div>
        FPS {fps() ?? "..."}, seed {offers().play?.seed ?? "none"}
      </div>
      <div>
        <button
          type="button"
          disabled={!offers().fill}
          onClick={() => offers().fill?.((total) => total)}
        >
          Fill right
        </button>
        <button
          type="button"
          disabled={!offers().fill}
          onClick={() => offers().fill?.((total) => total + 1)}
        >
          Fill wrong
        </button>
        <button
          type="button"
          disabled={!offers().change}
          onClick={() => offers().change?.((due) => due)}
        >
          Right change
        </button>
        <button
          type="button"
          disabled={!offers().change}
          onClick={() => offers().change?.((due) => due + 1)}
        >
          Wrong change
        </button>
      </div>
      <div>
        Finish
        <For each={["0", "1", "2", "3"]}>
          {(stars) => (
            <button
              type="button"
              disabled={!offers().play}
              aria-label={`Finish with ${stars} stars`}
              onClick={() => {
                const shift = offers().play;
                shift?.finish(outcomeFor(shift.stage, stars));
              }}
            >
              {stars}
            </button>
          )}
        </For>
        stars
      </div>
      <div>
        <button
          type="button"
          disabled={!offers().mapShown || offers().allOpen}
          onClick={() => offer({ allOpen: true })}
        >
          Open all stages
        </button>
      </div>
    </>
  );
}

// Returns what closes it.
function openPanel() {
  const host = document.createElement("aside");
  host.className = "dev-panel";
  host.popover = "manual";
  // A click leaves the focus where the screen has it.
  host.addEventListener("mousedown", (event) => event.preventDefault());
  const dispose = render(() => <Panel />, host);
  // Everything outside a modal <dialog> is inert, so the panel moves into the one that is open.
  const place = () => {
    const parent = document.querySelector("dialog:modal") ?? document.body;
    if (host.parentElement === parent) {
      return;
    }
    parent.append(host);
    host.showPopover();
  };
  const observer = new MutationObserver(place);
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributeFilter: ["open"],
  });
  place();
  return () => {
    observer.disconnect();
    dispose();
    host.remove();
  };
}

export function mountDevPanel() {
  let close: (() => void) | undefined;
  document.addEventListener("keydown", (event) => {
    if (event.key !== "`" || event.repeat) {
      return;
    }
    if (close) {
      close();
      close = undefined;
    } else {
      close = openPanel();
    }
  });
}
