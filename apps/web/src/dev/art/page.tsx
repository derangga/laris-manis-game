import { Show } from "solid-js";
import { Layers } from "../../ui/layers";
import { artGroups } from "./art-views";
import type { ArtGroup } from "./art-views";

const BACKGROUNDS = {
  sky: "linear-gradient(#6fd0da, #ddf5ea)",
  wood: "linear-gradient(#e9a41f, #ffcf57)",
  wall: "#18a5a0",
  cream: "#fff4dc",
};

const ROW = {
  display: "flex",
  "flex-wrap": "wrap",
  "align-items": "flex-end",
  gap: "16px",
  padding: "16px",
} as const;

// The number on the corner of a box of 10.
const TEN = {
  position: "absolute",
  right: "-3px",
  top: "-7px",
  "box-sizing": "border-box",
  "min-width": "24px",
  border: "2px solid #12363a",
  "border-radius": "7px",
  background: "#ffffff",
  font: "900 14px/17px var(--font-game)",
  "text-align": "center",
} as const;

function ArtSection(props: ArtGroup) {
  return (
    <section>
      <h2>{props.title}</h2>
      <div style={{ ...ROW, background: BACKGROUNDS[props.background] }}>
        {props.views.map((view) => (
          <figure style={{ margin: "0" }}>
            <div
              style={{
                position: "relative",
                overflow: view.whole ? "visible" : "hidden",
                // Room for arms, ropes and ribbons that reach outside their box.
                margin: view.whole ? "40px 40px 24px" : "0",
                width: `${view.width}px`,
                height: `${view.height}px`,
              }}
            >
              <Layers layers={view.layers} />
              {view.picture && <img src={view.picture} alt="" width="100%" height="100%" />}
              <Show when={view.souvenir}>
                {(souvenir) => (
                  <>
                    <img
                      src={souvenir()}
                      alt=""
                      width={view.width * 0.5}
                      style={{
                        position: "absolute",
                        left: `${view.width * 0.22}px`,
                        top: `${view.width * 0.42}px`,
                      }}
                    />
                    <span style={TEN}>10</span>
                  </>
                )}
              </Show>
              {view.texts?.map(({ text, x, top, size }) => (
                <span
                  style={{
                    position: "absolute",
                    left: `${x}px`,
                    top: `${top}px`,
                    transform: "translateX(-50%)",
                    font: `900 ${size}px/34px var(--font-game)`,
                  }}
                >
                  {text}
                </span>
              ))}
            </div>
            <figcaption style={{ background: "#ffffff", width: "max-content" }}>
              {view.label}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export default function ArtPage() {
  return (
    <main
      style={{
        position: "fixed",
        inset: "0",
        overflow: "auto",
        padding: "16px",
        background: "#ffffff",
        color: "#12363a",
        font: "12px/1.4 system-ui, sans-serif",
      }}
    >
      {artGroups.map((group) => (
        <ArtSection {...group} />
      ))}
    </main>
  );
}
