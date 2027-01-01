# Laris Manis

## Why

A math game for children aged 7 to 10, often on a cheap phone, in Indonesian. They run Nenek's shop and add up the prices themselves: the register never does it for them, on any screen.

The solo game is built and comes out first: six worlds of four stages. Sign-in and the cloud save come next, then co-op. The documents already describe both, and the TLA+ models in `specs/` check co-op. `apps/worker` and `packages/protocol` hold the start of the cloud save, which no screen uses yet. None of co-op exists.

## What

A Bun workspace in TypeScript, with Solid 2, Vite and our own WebGL2 renderer. The whole game is 3D, and there is no 2D fallback.

- `packages/game`: the rules (stages, customers, prices, stars), without a screen
- `packages/renderer`: `look3/` draws the 3D shop
- `packages/art`: icons and other small SVG drawings
- `apps/web/src/shift`: the shift, the main screen. `view.ts` is the seam between it and what draws the shop.
- `apps/web/src/village`: the 3D shop and its people, for every world
- `apps/web/src/world`: what is different in each world, on the page and in its models
- `apps/web/messages/id.json`: the words of the game
- `apps/worker`: the Cloudflare Worker and its D1 database, in Effect. `alchemy.run.ts` is the stack.
- `packages/protocol`: the API between the Worker and the client, written once
- `design/3d/warung-look-3`: the Blender scripts that make the models and most pictures. Change the script and export again, as the exported files are overwritten.
- `e2e`: the browser tests

## How

Use `bun`, inside `nix develop` if it is not installed. Check your work with these, one after another, because they write the same generated files and fail when they overlap:

1. `bun run lint` (`bun run format` fixes the layout)
2. `bun run typecheck`
3. `bun run test`
4. `bun run build`, then `bun run size`
5. `bun run test:e2e` after a change that a player can see. CI does not run it.

Commit when the owner asks, straight on `master`.

## Read before you start

Choose what fits the task:

- `docs/system-design.md`: the rules of the game and why. Section 3 is the shift, section 4 is solo play. A change of a rule changes this file too.
- `docs/design-system.md`: what the owner decided for the screens of each world
- `design/rules.md`: sizes, colors, motion and how the characters talk
- `design/3d/warung-look-3/README.md`: before any work on a model or a picture made from one
- `docs/local-development.md`: section 6 has the dev pages, which open any stage directly
- `docs/tech-stack.md`: why each tool, and the limits of phones
- `README.md`: all other documents, such as sound, story, release and playtest
