// The Cloudflare stack. `bun alchemy deploy --stage <name>` creates one copy of it for each stage.
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Effect from "effect/Effect";

// Vite puts a hash in these names, so a browser may keep them for good. Everything else, /sw.js too,
// keeps Cloudflare's default and is checked again on each load.
// shortcut: a 404 under /assets gets this header too, so before production check that no deploy brings
// an old name back. Avoiding it needs a Worker script.
// Cloudflare compresses no model/gltf-binary, so the 3D models go out under a type that it does.
const CACHE = `/assets/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*.glb
  Content-Type: application/wasm
`;

// Search engines must not list anything but production.
const NOINDEX = `/*
  X-Robots-Tag: noindex
`;

export default Alchemy.Stack(
  "laris-manis",
  // CI runners keep nothing, so the state lives in the Cloudflare account.
  { providers: Cloudflare.providers(), state: Cloudflare.state() },
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const isProd = stage === "prod";
    // No script: Cloudflare serves the built files itself. Run `bun run build` first.
    const web = yield* Cloudflare.Worker("Web", {
      name: `laris-manis-${stage}`,
      // Alchemy finds the zone rangga.site by this name, and makes the DNS record and the certificate.
      // The zone itself stays out of the stack, because a destroy would take other sites down with it.
      ...(isProd && { domain: "larismanis.rangga.site" }),
      // One address for players, because the stars are saved for each address.
      workersDev: !isProd,
      assets: {
        directory: "apps/web/dist",
        // /privasi serves privasi.html. There is no 404.html, so an unknown path is a bare 404.
        htmlHandling: "auto-trailing-slash",
        notFoundHandling: "404-page",
        headers: isProd ? CACHE : CACHE + NOINDEX,
      },
    });
    return { url: web.url };
  }),
);
