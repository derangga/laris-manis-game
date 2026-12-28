import type { Plugin } from "vite";

// What Vite puts in <head> for the game. There the stylesheet holds back the loading screen.
const BUILT = [
  /[ \t]*<link rel="stylesheet"[^>]*>\n?/g,
  /[ \t]*<script type="module"[^>]* src="[^"]*"[^>]*><\/script>\n?/g,
];

export function loadingScreen(): Plugin {
  return {
    name: "loading-screen",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler: (html, { path }) => (path === "/index.html" ? afterCard(html) : html),
    },
  };
}

// Moves the game's stylesheet and script to the end of <body>, after the loading screen.
export function afterCard(html: string): string {
  const tags = BUILT.flatMap((tag) => html.match(tag) ?? []);
  if (!tags.some((tag) => tag.includes("<script"))) {
    throw new Error("The built index.html has no entry script");
  }
  const rest = BUILT.reduce((left, tag) => left.replace(tag, ""), html);
  return rest.replace("</body>", () => `${tags.join("")}</body>`);
}
