import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import { cleanup } from "./cleanup";
import { appConfig } from "./config";
import { layerD1 } from "./db";
import { layerGoogleAuth } from "./google";
import { layerRateLimiter, layerSignInLimiter } from "./rate-limiter";
import { layerRoutes } from "./routes";

// Vite puts a hash in these names, so a browser may keep them for good. Everything else, /sw.js too,
// keeps Cloudflare's default and is checked again on each load.
// shortcut: a 404 under /assets gets this header too, so before production check that no deploy brings
// an old name back. Files are served without running the Worker, so it cannot correct this.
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

// One for each stage. The path is from the repo root, where Alchemy runs.
const Database = Cloudflare.D1.Database("DB", { migrations: "./apps/worker/migrations" });

export default class Web extends Cloudflare.Worker<Web>()(
  "Web",
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const isProd = stage === "prod";
    // The browser tests give it a port of their own.
    const port = yield* Config.Port("WORKER_PORT").pipe(Config.withDefault(1337));
    return {
      name: `laris-manis-${stage}`,
      main: import.meta.url,
      compatibility: { date: "2026-11-17" },
      dev: { port, strictPort: true },
      // Cloudflare would log the callback's address, which holds the code and the state.
      observability: {
        enabled: true,
        redactQueryString: true,
        logs: { enabled: true, invocationLogs: false },
      },
      // Alchemy finds the zone rangga.site by this name, and makes the DNS record and the certificate.
      // The zone itself stays out of the stack, because a destroy would take other sites down with it.
      ...(isProd && { domain: "larismanis.rangga.site" }),
      // One address for players, because the stars are saved for each address.
      workersDev: !isProd,
      assets: {
        // Run `bun run build` first.
        directory: "apps/web/dist",
        // /privasi serves privasi.html. The build's 404.html is empty, so an unknown path is a bare 404.
        htmlHandling: "auto-trailing-slash",
        notFoundHandling: "404-page",
        headers: isProd ? CACHE : CACHE + NOINDEX,
        // Cloudflare serves the files itself. Only these run the Worker.
        runWorkerFirst: ["/api/*", "/auth/*"],
      },
    } as const;
  }),
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const config = yield* appConfig(stage);
    const db = layerD1(yield* Cloudflare.D1.QueryDatabase(yield* Database));
    // 10 a minute for each address. The ids are ours alone in the Cloudflare account.
    const addressLimit = yield* Cloudflare.Workers.RateLimit("ADDRESS_LIMIT", {
      namespaceId: 16_601,
      simple: { limit: 10, period: 60 },
    });
    const signInLimit = yield* Cloudflare.Workers.RateLimit("SIGN_IN_LIMIT", {
      namespaceId: 16_701,
      simple: { limit: 10, period: 60 },
    });
    // A free account has 5 cron triggers, and a preview's database goes with it. So only production.
    if (stage === "prod") {
      yield* Cloudflare.Workers.cron("0 3 * * *", () => cleanup().pipe(Effect.provide(db)));
    }
    const routes = layerRoutes(config).pipe(
      Layer.provide([
        db,
        layerRateLimiter(addressLimit),
        layerSignInLimiter(signInLimit),
        layerGoogleAuth(config.google).pipe(Layer.provide(FetchHttpClient.layer)),
      ]),
    );
    return { fetch: yield* HttpRouter.toHttpEffect(routes) };
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        Cloudflare.D1.QueryDatabaseBinding,
        Cloudflare.Workers.RateLimitBinding,
        Cloudflare.Workers.CronEventSourceLive,
      ),
    ),
  ),
) {}
