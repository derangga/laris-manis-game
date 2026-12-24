import type { Component } from "solid-js";
import { render } from "@solidjs/web";
import { App } from "./App";
import "./ui/tokens.css";
import "./ui/parts.css";
import "./ui/game.css";

// iOS Safari applies :active only when the page listens for touches.
document.addEventListener("touchstart", () => {}, { passive: true });

// After load, so that the download of the files does not slow the first screen.
function registerServiceWorker() {
  if (import.meta.env.MODE !== "production") {
    return;
  }
  // Missing on plain http, and refused when storage is blocked. The game then needs internet.
  addEventListener("load", () => {
    void navigator.serviceWorker?.register("/sw.js").catch(() => {});
  });
}

async function loadDevPage(path: string, root: HTMLElement) {
  const pages = import.meta.glob<{ default: Component }>("./dev/*/page.tsx");
  const load = pages[`./dev/${path.slice("/dev/".length).replace(/\/$/, "")}/page.tsx`];
  if (!load) {
    root.textContent = `Dev page not found: ${path}`;
    return;
  }
  const { default: Page } = await load();
  render(() => <Page />, root);
}

const root = document.getElementById("root");
if (!root) {
  throw new Error("index.html has no #root");
}

registerServiceWorker();

const devPages = import.meta.env.DEV || import.meta.env.MODE === "phone-test";
if (devPages && location.pathname.startsWith("/dev/")) {
  await loadDevPage(location.pathname, root);
} else {
  root.classList.add("game");
  // No menu at a right click or a long press.
  root.addEventListener("contextmenu", (event) => event.preventDefault());
  render(() => <App />, root);
}

// Last, so that the first screen does not wait for it.
if (import.meta.env.DEV) {
  const { mountDevPanel } = await import("./dev/panel/DevPanel");
  mountDevPanel();
}
