import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import type { HtmlTagDescriptor, Plugin } from "vite";

// The .env of the whole repo, not of apps/web.
const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

// Where each page is served.
const PAGES = new Map([
  ["/index.html", "/"],
  ["/privasi.html", "/privasi"],
  ["/tentang.html", "/tentang"],
  ["/ketentuan.html", "/ketentuan"],
]);

// The search description of index.html, which a test compares.
export const DESCRIPTION =
  "Game berhitung untuk anak 7 sampai 10 tahun. Bantu Nenek jaga warung sambil berlatih penjumlahan, kembalian, perkalian, dan diskon. Tanpa iklan.";

// The tags that need a full address. A real environment variable wins over .env.
export function linkPreview(): Plugin {
  let mode: string;
  return {
    name: "link-preview",
    configResolved(config) {
      mode = config.mode;
    },
    transformIndexHtml: (_html, { path }) =>
      addressTags(loadEnv(mode, repoRoot, "APP_ORIGIN").APP_ORIGIN, path),
  };
}

// What a search engine reads about the game, as schema.org writes it.
function about(url: string, image: string) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: "Laris Manis", url, inLanguage: "id" },
      {
        "@type": ["VideoGame", "WebApplication"],
        name: "Laris Manis",
        url,
        image,
        description: DESCRIPTION,
        inLanguage: "id",
        genre: "Edukasi",
        applicationCategory: "GameApplication",
        operatingSystem: "Any",
        audience: { "@type": "PeopleAudience", suggestedMinAge: 7, suggestedMaxAge: 10 },
      },
    ],
  };
}

// `origins` is one address, or several with commas.
export function addressTags(origins = "", path = "/index.html"): Array<HtmlTagDescriptor> {
  const origin = origins
    .split(",")
    .map((address) => address.trim())
    .find((address) => URL.canParse(address) && new URL(address).protocol === "https:");
  const page = PAGES.get(path);
  // A chat app cannot fetch a relative or http address, so no tag is better than a broken one.
  if (!origin || !page) {
    return [];
  }
  const url = new URL(page, origin).href;
  const canonical: HtmlTagDescriptor = {
    tag: "link",
    attrs: { rel: "canonical", href: url },
    injectTo: "head",
  };
  // Only the game is shared with a picture.
  if (page !== "/") {
    return [canonical];
  }
  const picture = new URL("/link-preview.jpg", origin).href;
  return [
    canonical,
    ...[
      { property: "og:url", content: url },
      { property: "og:image", content: picture },
      { name: "twitter:image", content: picture },
    ].map((attrs): HtmlTagDescriptor => ({ tag: "meta", attrs, injectTo: "head" })),
    {
      tag: "script",
      attrs: { type: "application/ld+json" },
      children: JSON.stringify(about(url, picture)),
      injectTo: "head",
    },
  ];
}
