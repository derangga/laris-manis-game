# Laris Manis: tech stack

Draft 11, 1 January 2027. See also [the system design](system-design.md), [the database design](database-design.md), [local development](local-development.md), [formal verification](formal-verification.md), [the release plan](release-plan.md), [the sound design](sound-design.md) and [privacy and consent](privacy-and-consent.md).

## Stack at a glance

| Concern | Choice |
|---|---|
| Language | TypeScript, strict mode |
| Hosting | Cloudflare Workers, with the client served as static assets |
| Co-op rooms | Durable Objects, one `Room` class |
| Database | D1, added with accounts |
| Backend | Effect 4 |
| API contract | Effect `HttpApi` in a shared package. The Worker implements it, and the web client is derived from it. |
| Infrastructure as code | Alchemy v2, exact version pinned |
| UI | Solid 2, Vite, plain CSS |
| Client state | Solid signals. Effect loads only for accounts and co-op. |
| Game rules | Plain TypeScript package, shared by the browser and the Room |
| Rendering | Our own 3D renderer in WebGL2, without a 3D library |
| Art | 3D models and pictures, made with Blender scripts. Icons are vector shapes in code. |
| Sound | ZzFX for effects, a small Web Audio sequencer for music |
| Sign-in | Google, for parents. One save for each account. Co-op adds child profiles. |
| Languages | Paraglide JS. Only Indonesian until World 1 is tested, then English. |
| Offline | A small service worker of our own, and a web app manifest |
| Tooling | Bun workspaces, Nix dev shell, oxlint, oxfmt |
| Tests | `bun test` for rules and handlers, Playwright in the browser, also for two-player shifts |
| Formal verification | TLA+ models of the account and the co-op Room, checked with everystate, exact version pinned in `flake.nix` |

## 1. Child safety rules shape the design

Our players are 7 to 10, so these rules affect the architecture, not only the privacy page. This section is based on news and law-firm summaries. It is not legal advice, so check the regulation itself before accounts go public.

Indonesia's PP Tunas (PP 17/2025) and its implementing rule, Permen Komdigi 9/2026, say:

- A child under 13 may have an account only on a product made for children, rated low risk, and with a parent's consent ([IGNOS](https://ignoslaw.com/wawasan/platform-digital-dan-perlindungan-anak-implementasi-peraturan-menteri-komdigi-no-9-tahun-2026.html)).
- The operator assesses its own product on seven risk aspects. One high aspect makes the whole product high risk ([Katadata](https://katadata.co.id/digital/teknologi/69ae6fb6aafa6/ciri-ciri-aplikasi-yang-dilarang-dipakai-anak-mulai-28-maret-medsos-termasuk)).
- Contact with strangers is one of those aspects. Its indicators include strangers finding a child's account, and a child interacting with strangers in any form (same source).

A high-risk rating would mean our players could not have accounts at all.

**Design rules that follow:**

- No public matchmaking, no player search, no public profiles, and no leaderboard with names.
- No free text between players. Co-op uses fixed message bubbles, and the protocol accepts only their IDs.
- A parent signs in with Google. The account holds one save, and co-op adds child profiles. In Indonesia, Google requires age 13 to manage your own account ([Google](https://support.google.com/accounts/answer/1350409?hl=id)), so most of our players cannot sign in alone.
- We do not ask for a real name, photo, birth date, school or age.
- In co-op, a child profile has a nickname from a word list and an avatar from our own templates. Players cannot upload an avatar image. The eight templates are made from art we already have.
- Players join by room code or invite link, and the host must accept a friend before they enter.
- Solo play needs no account. Its progress stays in the browser.

## 2. Cloudflare

| Product | Use it? | For |
|---|---|---|
| Worker | Yes | API, sign-in, WebSocket upgrade |
| Static assets | Yes | The whole client. Requests to static assets are free ([docs](https://developers.cloudflare.com/workers/platform/pricing/)). |
| Durable Objects | From step 3 | `Room`: one object for each co-op room |
| D1 | From step 2 | Parents, sessions, profiles, stage progress |
| Rate Limiting | From step 2 | Sign-in and checks for a deleted profile. From step 3 also room creation and code guesses. |
| KV | No | Sessions fit in D1 |
| R2 | No | The models and pictures are static assets, and code makes the sound. Add it if we record many voice lines. |
| Queues | No | Nothing runs in the background yet |

**Room codes.** The code is the Room's name, so no lookup table is needed. A 6-character code from 29 easy-to-read characters has about 595 million values. Rate limits and host approval cover the rest.

**Cost of co-op.** This is the worst case, where a 128 MB room stays in memory the whole time:

| | Free plan | Paid plan |
|---|---|---|
| Included duration | 13,000 GB-s a day | 400,000 GB-s a month |
| 5-minute rooms that fit | About 346 a day | About 10,600 a month |
| After that | Requests fail until the next day | About $0.47 for each 1,000 rooms |

The duration limits come from [Cloudflare's pricing page](https://developers.cloudflare.com/durable-objects/platform/pricing), and the room counts are calculated from them. The free plan also allows 100,000 SQL rows written a day, and each `setAlarm()` counts as one. The Room saves after every action, because an idle Room can lose its memory after about 10 seconds. A shift of 100 actions writes about 120 rows, so the limit is about 830 shifts a day.

## 3. Game rules

`packages/game` is plain TypeScript with no dependencies. It runs in the browser for solo play and inside the Room for co-op, so both follow the same rules.

```ts
start(stage: StageId, options: ShiftOptions, seed: number, now: number): Shift
apply(shift: Shift, seat: Seat, action: Action, now: number): Result<Step, Rejected>
expire(shift: Shift, now: number): Step        // patience ran out, or the shift ended
nextDeadline(shift: Shift): number | null      // when to call expire
```

The system design lists the other functions, such as `pause()`, `resume()` and `outcome()`.

- **Time is an input.** Customer patience is a deadline, not a countdown. The code never reads the clock itself, so a test can run a 2-minute shift instantly.
- **Randomness comes from a seed.** The same seed gives the same customers and prices. Bugs are repeatable, and both co-op players get the same shift.
- **Property tests check fairness.** For thousands of seeds, they check that totals stay in the stage's range, the drawer can always make the change, the trays can always fill the boxes, and 3 stars are reachable.

## 4. Backend and co-op

The backend is fully Effect: routes, the Room, D1 access, sign-in and rate limits. Each outside dependency, such as storage, sockets or alarms, is an Effect service, so tests can replace it with an in-memory one. The Room wraps `packages/game` in a thin Effect layer.

```
A taps "send price"
  → A's screen updates at once
  → the Room checks the action with apply() and gives it a sequence number
  → B sees the price
```

- **One contract for both sides.** `packages/protocol` defines routes, errors and room messages once. A change on one side stops the build on the other. The system design has the rules and an example.
- **No server tick.** Players stay at separate stations and do not walk around, so there are no positions to sync. Each action is one tap, and is sent once. The coins on the change tray stay local until the player taps Oke.
- **The Room decides.** The client runs the same `apply()` to react immediately, then accepts the Room's version if they differ.
- **One alarm holds the earliest deadline.** The handler compares timestamps, because an alarm can fire late.
- **WebSockets use the Hibernation API,** so a quiet room stops costing duration.
- **A missed message triggers a fresh snapshot.** The client sees a gap in the sequence numbers and asks for the full state.
- **On disconnect,** the Room pauses for 30 seconds. After that, Oyen takes over the missing player's job, if the other child is still there.
- **TLA+ checks the order of events.** Models cover joining, pausing, Oyen, resent taps, and saving stars. They found five gaps in the first design. Property tests still cover the sums.

## 5. Frontend

Solid handles the map, dialogs, settings and the controls around the shop. The renderer draws the shop itself and does not depend on Solid.

Many players will use budget phones and mobile data, so the first download matters. I bundled the libraries separately to compare them:

| Bundle | Gzipped |
|---|---|
| Solid 2 | 17 KB |
| Effect atoms for Solid, with the Effect code they need | 58 KB |
| Solid, atoms, Schema and Effect core together | 66 KB |

Solo play has no server, no messages to decode and nothing to retry, so it does not need Effect:

- Solo play and the map use Solid signals and `packages/game`.
- Accounts and co-op load as separate chunks with `import()`. Effect Schema and the API client live there.
- CI fails if stage 1-1 needs more than 112 KB of gzipped JavaScript. The other limits, also for models and pictures, are in `scripts/size.ts`.

Using Effect everywhere in the client would add about 50 KB to the first load.

The derived API client is about 69 KB gzipped, including the Effect code it needs. The room messages alone are about 25 KB. Both numbers come from a small test with one endpoint and two message types. Solo players never download either of them.

## 6. Rendering

### Art style: 3D, in the look of the village

The game was planned as flat 2.5D. On 25 December 2026 the owner chose 3D, after seeing the first village scene, and now every world is 3D. The camera looks down a little at the shop. The people are whole bodies with bones, and the light, the shadows and the thin outlines are drawn live.

| Layer | Made with | Contents |
|---|---|---|
| Shop | WebGL2 and `.glb` models | The title, every shift and its result |
| Pictures | `.webp`, rendered from the same models | Maps, stories, badges, choosing a child, and goods on the page |
| Interface | Solid and CSS | Number pad, prices, hints, dialogs, settings |

- **Models come from scripts.** The scripts in `design/3d/warung-look-3` build everything in Blender. Its [README](../design/3d/warung-look-3/README.md) says how.
- **Worlds share models.** A file of a world holds only what is new, and borrows the rest from the files before it.
- **Each world loads its own art.** The browser gets it when the player opens that world, or a little earlier.
- **A slow phone gets light 3D:** one pixel for each point, no outlines and no moving shadows. Every world does this, from the same shift on. A phone counts as slow under 40 frames a second over 5 seconds, which is still a guess. A late model is waited for, and a phone that cannot draw 3D gets a card that says so.
- **Numbers stay in the DOM where possible.** They are the point of the game, and the browser gives us sharp text, scaling and screen reader support.

### GPU API: WebGL2

WebGPU ships in Chrome, Edge, Firefox and Safari. But on Android it needs version 12 or later with a Qualcomm or ARM GPU, and on iPhone it needs iOS 26 ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)). Older family phones will miss it, so WebGL2 has to be good in any case.

A test page draws the village with WebGPU too. [The WebGPU test](3d-webgpu-plan.md) says which result on two phones would make it worth a second renderer.

### What we build

- The reader for our models, which joins the files of a world
- The renderer: toon light, shadows, bones, outlines and pictures
- The camera and its moves
- Hit testing for taps
- Recovery when the browser drops the WebGL context

The game has no dragging. Every action is a tap, in solo and in co-op. Two rules keep taps fast:

- **Hit testing is synchronous.** The places of what can be tapped stay on the main thread, so a tap gets its answer in the same event.
- **Drawing starts on the main thread.** The draw data is plain arrays, so it can move to a worker later if a real phone drops frames.

## 7. Sound

All sound goes through one Web Audio graph, with a separate switch for effects and music. The sound design lists every sound.

- **Effects use ZzFX.** We copy its small MIT-licensed synth into the repo, keep the license notice, and render each sound into an audio buffer.
- **Sounds are built in small batches.** Browsers allow audio only after a tap. We build the first few sounds then and the rest while idle, so the first tap does not freeze.
- **Music is our own sequencer.** Tempo is a parameter, so the music can speed up when the queue gets long.
- **Repeated sounds vary in pitch.** Coins and item taps would get tiring otherwise.
- **Voices need another method.** ZzFX makes effects, not speech. Characters can "talk" in short synthesized babble. A real "Laris manis!" from Nenek would be one small recorded file.
- **The iPhone silent switch mutes the game.** That is the default for Web Audio, and I would keep it so a parent can silence the game. A page cannot read the switch, so the sound settings should mention it.

## 8. Phone limits

| Limit | What we do |
|---|---|
| iPhone cannot make a canvas fullscreen. caniuse lists only [partial support through iOS 27.2](https://caniuse.com/mdn-api_element_requestfullscreen), and developers have [asked WebKit for it since 2020](https://bugs.webkit.org/show_bug.cgi?id=206854). | Draw the game sideways, so the player only turns the phone. This also works with rotation lock on. The settings explain Add to Home Screen, which hides the browser bar. |
| Android can go fullscreen and lock landscape. | Do both when the player taps Main, in portrait or on the title. Turning the phone alone does not count as a tap. A computer never goes fullscreen. |
| Safari deletes data saved by scripts after 7 days of browser use without a visit. [Home Screen apps are exempt](https://bugs.webkit.org/show_bug.cgi?id=209501). | Save solo progress in `localStorage` with a version number. Tell parents that signing in keeps the stars safe. |
| Phones sleep, and calls interrupt. | Hold a wake lock during a shift. Pause solo play when the page is hidden. |

## 9. Data

D1 starts in step 2:

| Table | Holds |
|---|---|
| `parents` | Google account ID, email, consent time and consent version |
| `sessions` | Hashed session token, parent, expiry |
| `profiles` | The choice of Bimo or Tala, parent. One for each parent. Co-op adds nickname and avatar. |
| `progress` | Profile, stage, best stars, gold star |

There is no table of finished shifts. Progress only keeps the best result, so saving twice is safe.

Deleting a parent deletes everything under it.

## 10. Project structure

```
laris-manis/
├── alchemy.run.ts       the Cloudflare stack
├── apps/
│   ├── web/             Solid: opening, choosing a child, map, shift screen, settings, sound
│   └── worker/          Effect: routes, D1 and the daily cleanup. The Room comes in step 3.
├── packages/
│   ├── art/             icons, stars, badges and other drawings as SVG paths. No dependencies.
│   ├── game/            stages, customers, prices, stars. No dependencies.
│   ├── renderer/        the 3D renderer. No dependencies.
│   └── protocol/        the contract: API and errors in step 2, room messages in step 3. Uses effect and game.
├── design/              design rules, and the 3D models with their scripts
├── specs/               TLA+ models of the Room, and suite.json
└── e2e/                 Playwright
```

`game`, `renderer` and `art` import nothing from the workspace. `web` and `worker` share code only through `game` and `protocol`, and never import each other. The version of `effect` is set once for the whole workspace, so both sides always use the same one.

## 11. Build order

| Step | Build | Finished when |
|---|---|---|
| 0. Renderer test | One counter scene: 10 items to tap, 3 puppet customers, coins and sound, also drawn sideways on an iPhone | It holds 60 fps on a cheap Android phone and an older iPhone |
| 1. Solo | The opening, choosing Bimo or Tala, World 1, `packages/game`, saves in the browser, the service worker. The Worker only serves files. | A child finishes 1-1 without help |
| 2. Sign-in and cloud save | D1, parent sign-in, consent, terms, the save in the account, deleting the account | A child finds their stars on a second phone, and a parent can delete the account |
| 3. Co-op | Child profiles, Room, room codes, TLA+ checks in CI | Two phones finish a shift, including one disconnect, and the recorded run matches the model |
| 4. More | Worlds 2 to 6, which are built, and maybe WebGPU | |

The renderer comes first because it is the least certain part.

## 12. Risks

- **No cheap phone has run the 3D game yet.** Nobody knows its frame rate there. On 31 December 2026 the owner chose to skip that test. Worlds 2 to 6 also need a look on a real phone and a tablet, and nobody has listened to the sounds of World 6 yet.
- **Effect's HTTP API modules are marked unstable.** A minor release can change them. Pin the exact version and read the release notes before an upgrade.
- **Alchemy v2 is still in beta** (`2.0.0-beta.88`). Pin the exact version and upgrade on purpose. Its Cloudflare package, `effect` and the `@effect/platform-*` packages are pinned with it in the root `package.json`. It keeps the state of the stages in the Cloudflare account, see [the release plan](release-plan.md#3-secrets).
- **everystate is new.** Its first npm version is from November 2026. It reads normal TLA+ files, so we can run the same models with TLC, the standard checker, if needed.
- **The risk assessment must be reported to the ministry.** Do it before accounts go public.

## 13. Open decisions

**Effect in the client.** Only for accounts and co-op, or everywhere? This draft assumes only there.

Decided on 24 December 2026: a friend's parent must sign in before the friend can join. It slows down a WhatsApp invite, but co-op saves to both accounts, and it gives us a clear place to ask for consent.
