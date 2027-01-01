// The Cloudflare stack. `bun alchemy deploy --stage <name>` creates one copy of it for each stage,
// and `alchemy dev` runs it on this computer.
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Alchemy from "alchemy";
import * as Command from "alchemy/Command";
import * as Config from "effect/Config";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import Web from "./apps/worker/src/index";

// Only `alchemy dev` keeps its state on this computer. A deploy and a destroy always use the store in
// the Cloudflare account, because CI runners keep nothing.
const state = Layer.unwrap(
  Alchemy.ALCHEMY_DEV.pipe(
    Effect.map((dev) => (dev ? Alchemy.localState() : Cloudflare.state())),
    Effect.orDie,
  ),
);

export default Alchemy.Stack(
  "laris-manis",
  { providers: Cloudflare.providers(), state },
  Effect.gen(function* () {
    const web = yield* Web;
    // Vite serves the client and passes /api and /auth on to the Worker. The browser tests serve a
    // build of their own instead.
    const client = yield* Config.Boolean("DEV_CLIENT").pipe(Config.withDefault(true));
    if ((yield* Alchemy.ALCHEMY_DEV) && client) {
      const lan = yield* Config.Boolean("DEV_LAN").pipe(Config.withDefault(false));
      yield* Command.Dev("Vite", {
        command: `bun run --cwd apps/web dev${lan ? " --host" : ""}`,
        port: 5173,
      });
    }
    return { url: web.url };
  }),
);
