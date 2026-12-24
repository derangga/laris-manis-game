import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import type { HtmlTagDescriptor, Plugin } from "vite";

// The .env of the whole repo, not of apps/web.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

// The link preview tags that need a full address. A real environment variable wins over .env.
export function linkPreview(): Plugin {
  let mode: string;
  return {
    name: "link-preview",
    configResolved(config) {
      mode = config.mode;
    },
    // Only the game is shared with a picture, not the privacy page.
    transformIndexHtml: (_html, { path }) =>
      path === "/index.html" ? addressTags(loadEnv(mode, repoRoot, "APP_ORIGIN").APP_ORIGIN) : [],
  };
}

// `origins` is one address, or several with commas.
export function addressTags(origins = ""): Array<HtmlTagDescriptor> {
  const origin = origins
    .split(",")
    .map((address) => address.trim())
    .find((address) => URL.canParse(address) && new URL(address).protocol === "https:");
  // A chat app cannot fetch a relative or http address, so no tag is better than a broken one.
  if (!origin) {
    return [];
  }
  const picture = new URL("/link-preview.png", origin).href;
  return [
    { property: "og:url", content: new URL("/", origin).href },
    { property: "og:image", content: picture },
    { name: "twitter:image", content: picture },
  ].map((attrs) => ({ tag: "meta", attrs, injectTo: "head" }));
}
