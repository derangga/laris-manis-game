import { type Component } from "solid-js";
import { render } from "@solidjs/web";

function App() {
  return null;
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
if (!root) throw new Error("index.html has no #root");

const devPages = import.meta.env.DEV || import.meta.env.MODE === "phone-test";
if (devPages && location.pathname.startsWith("/dev/")) {
  void loadDevPage(location.pathname, root);
} else {
  render(() => <App />, root);
}
