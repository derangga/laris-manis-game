# Laris Manis: issues for steps 0 and 1

Draft 1, 24 December 2026. 31 issues for [derangga/laris-manis-game](https://github.com/derangga/laris-manis-game). Each one can be finished and checked on its own. "After" lists the issues that must be done first.

Step 2 gets its own list after the World 1 playtest and the legal check.

## Overview

| # | Issue | After |
|---|---|---|
| **Step 0** | **Renderer test** | |
| 1 | Set up the repo and CI | |
| 2 | Draw the World 1 art as paths | 1 |
| 3 | Draw sprites with WebGL2 | 1 |
| 4 | Move the customers | 2, 3 |
| 5 | Find what the player taps, also when drawn sideways | 3 |
| 6 | Play the first sounds | 1 |
| 7 | Test the renderer on real phones | 4, 5, 6 |
| **Step 1** | **World 1 solo** | |
| 8 | Add the design tokens, font and Indonesian text | 1 |
| 9 | Make World 1 orders | 1 |
| 10 | Serve one customer in the rules | 9 |
| 11 | Add time to the rules | 10 |
| 12 | Count stars and open stages | 11 |
| 13 | Play one customer on screen | 7, 8, 10 |
| 14 | Play a whole shift | 11, 13 |
| 15 | Show Nenek's help | 13 |
| 16 | Show the result of a shift | 12, 14 |
| 17 | Save progress on the device | 12 |
| 18 | Build the World 1 map | 8, 16, 17 |
| 19 | Build the title, the opening and choosing a child | 17, 18 |
| 20 | Pause, settings and the countdown | 14, 17 |
| 21 | Handle portrait, fullscreen and the iPhone | 5, 20 |
| 22 | Guide the first customer in 1-1 | 15, 17 |
| 23 | Offer help after two fails | 16, 17 |
| 24 | Fit the game to tablets | 14, 18 |
| 25 | Add all sounds and music | 6, 14, 16 |
| 26 | Show messages and the rest reminder | 17, 18 |
| 27 | Play without internet | 18 |
| 28 | Add the dev panel and the playtest log | 14, 17 |
| 29 | Deploy previews and production | 1 |
| 30 | Test whole shifts and check access for everyone | 19, 21, 22, 23 |
| 31 | Run the World 1 playtest | 24 to 30 |

Good to start side by side: 2, 3, 6, 8, 9 and 29, right after issue 1.

---

## Step 0: renderer test

### 1. Set up the repo and CI

Create the workspace from [the tech stack](tech-stack.md), section 10, with only `apps/web`, `packages/art`, `packages/game` and `packages/renderer`.

- [ ] Nix dev shell and Bun workspaces, with exact versions
- [ ] Vite with Solid 2, TypeScript in strict mode, oxlint, oxfmt
- [ ] `bun run dev:solo`, `dev:lan`, `test`, `typecheck` and `lint`
- [ ] A rule that `game`, `renderer` and `art` import nothing from the workspace
- [ ] CI runs lint, types and tests on a clean machine

**Done when** a new clone shows an empty page by following only section 3 of local development.

### 2. Draw the World 1 art as paths

Move the SVG files of the design system into `packages/art` as path strings with color names.

- [ ] The warung scene, the counter and the awning
- [ ] Egg, noodles, soap, soy sauce, bag and the "Rp" note
- [ ] The three regulars in separate parts: head, body, arms, eyes, moods
- [ ] Nenek, Oyen, and Bimo and Tala for the map
- [ ] `/dev/art` shows everything side by side

**Done when** `/dev/art` matches the design system at two sizes.

### 3. Draw sprites with WebGL2

- [ ] One renderer interface, with WebGL2 behind it
- [ ] The atlas painter: `Path2D` onto a canvas, once at load
- [ ] One instanced batch with position, rotation, scale, tint and tile
- [ ] Rebuild everything after the browser drops the context
- [ ] `/dev/renderer` with the counter scene and frames per second

**Done when** the scene draws, and still draws after `WEBGL_lose_context`.

### 4. Move the customers

- [ ] Puppets with parts that follow their parent
- [ ] Easing and simple timelines that can be interrupted
- [ ] Breathing, blinking, waving, stepping up, leaving, and holding out money, with the times from the design system
- [ ] With reduced motion everything stands still and still makes sense

**Done when** three customers move on `/dev/renderer` and no two breathe together.

### 5. Find what the player taps, also when drawn sideways

- [ ] Hit testing on the main thread, in the same event as the tap
- [ ] Targets are at least 48px
- [ ] `toGame(x, y)` for normal and sideways drawing
- [ ] `/dev/renderer?sideways=1` with 10 items to tap
- [ ] Tests for all four corners in both directions

**Done when** every item answers to the right tap on an iPhone held in portrait.

### 6. Play the first sounds

- [ ] One Web Audio graph with switches for effects and music
- [ ] ZzFX in the repo, with its license notice
- [ ] `tap`, `key`, `price`, `right`, `again` and `money` from [the sound design](sound-design.md)
- [ ] Sound starts after the first tap, and is built in small batches
- [ ] Without audio the game continues in silence

**Done when** the first tap plays a sound on Android and iPhone without a pause.

### 7. Test the renderer on real phones

- [ ] A cheap Android phone and an older iPhone
- [ ] The full counter scene with 10 items, 3 customers, coins and sound
- [ ] Write down frames per second, load time and problems in the issue

**Done when** both hold 60 frames a second for two minutes. If not, stop here and change the plan before step 1.

---

## Step 1: World 1 solo

### 8. Add the design tokens, font and Indonesian text

- [ ] CSS variables made from `tokens.json`, and the rules from `bundle.css`. Do not ship `bundle.js`.
- [ ] Grandstander as a file in the repo
- [ ] Paraglide with Indonesian only, using the installed plugin and not a website
- [ ] Solid versions of the buttons, dialog, message card, number pad and receipt

**Done when** no text is written directly in a component, and the parts match the design system.

### 9. Make World 1 orders

`packages/game`: the stage table and `start()`. Rules in [the system design](system-design.md), "Orders in World 1".

- [ ] The types `Shift`, `Customer`, `Money`, `StageId` and `ShiftOptions`
- [ ] Prices, totals, patience, shift length and targets for 1-1 to 1-4 in one table
- [ ] The same seed always gives the same shift
- [ ] No clock and no `Math.random()`

**Done when** property tests over 10,000 seeds for each stage find no total outside its range.

### 10. Serve one customer in the rules

- [ ] `apply()` for `reveal`, `enterTotal` and `takeMoney`
- [ ] Oyen packs in solo
- [ ] Three misses: puzzled, hint, shown answer. After the third the customer does not count.
- [ ] A total is rejected without a miss while a price is hidden

**Done when** tests cover every path from asking to leaving.

### 11. Add time to the rules

- [ ] `expire()`, `nextDeadline()`, `pause()` and `resume()`
- [ ] Patience stops when the total is right, and has 1 second extra
- [ ] The next customer after 2 seconds, or at once in 1-3
- [ ] At 0:00 nobody new comes, and the current order is finished
- [ ] `stopTimer()`, the options `patient` and `guided`, and no-timer mode with the target plus two

**Done when** a test runs a 2-minute shift in milliseconds, and a pause of any length changes no result.

### 12. Count stars and open stages

- [ ] `outcome()`, `openStages()` and `merge()`
- [ ] The minimum, the target, at most one wrong first try, and the gold star

**Done when** tests cover each line of the star table, and merging twice changes nothing.

### 13. Play one customer on screen

The first playable piece: `/dev/shift?stage=1-1&seed=42`.

- [ ] The shift screen at 640 x 360 and 844 x 390
- [ ] Tap an item, see the price, type the total, take the money
- [ ] Numbers stay in the DOM, and the scene is drawn by the renderer
- [ ] Options `stage`, `seed`, `speed`, `timer` and `guide`

**Done when** one customer can be served from start to goodbye on a phone.

### 14. Play a whole shift

- [ ] The waiting line, the patience meter, the clock and the served count
- [ ] Five items on the counter in 1-4
- [ ] No-timer mode hides the meter and the clock at once
- [ ] One timer that follows `nextDeadline()`

**Done when** all four stages can be played from the first customer to 0:00.

### 15. Show Nenek's help

- [ ] The puzzled customer, the hint and the blocks
- [ ] The hint starts from the largest price
- [ ] The words "salah" and "gagal" are never used

**Done when** each of the three steps matches the design for two, three and five items.

### 16. Show the result of a shift

- [ ] 1, 2 and 3 stars and the gold star
- [ ] The savings jar with one coin for each star
- [ ] The kind ending, with how many were still missing
- [ ] "Coba lagi" and "Main lagi" start with new prices in one tap
- [ ] The badge after 3 stars on all four stages

**Done when** every result can be opened from `/dev/shift` and matches the design.

### 17. Save progress on the device

[The database design](database-design.md), section 5.

- [ ] `larismanis.save` with a version number and a small hand-written check
- [ ] Keep the best result for each stage
- [ ] A damaged save is copied away, and the game starts fresh
- [ ] Without storage the game keeps playing from memory
- [ ] Ask the browser to keep the data

**Done when** tests cover a full storage, a blocked storage, a damaged save and an old version.

### 18. Build the World 1 map

- [ ] Four stages with stars, the next stage and locked stages
- [ ] The chosen child beside the current stage, and the face button
- [ ] The stage card with what each star needs
- [ ] The gate: 6 stars, then "Lulus 1-4 dulu", then "Segera buka" with Nenek's bubble

**Done when** passing a stage with one star opens the next, and no state leads to an empty page.

### 19. Build the title, the opening and choosing a child

- [ ] The title with Main and the settings
- [ ] Four pictures with "Lewati" and "Lanjut"
- [ ] Nobody is chosen at first, and the choice is saved
- [ ] From the map: go back, or "Lihat cerita"

**Done when** the opening plays once, and again only from "Lihat cerita" or without a save.

### 20. Pause, settings and the countdown

- [ ] The pause dialog with Lanjut, Ulangi and Peta
- [ ] Sound, music and no timer. No language choice.
- [ ] The version number, and "Privasi" to the privacy page
- [ ] Pause when the page is hidden
- [ ] "3, 2, 1" after every pause
- [ ] Ulangi and Peta do not count as a fail

**Done when** switching apps in the middle of a shift costs no patience.

### 21. Handle portrait, fullscreen and the iPhone

- [ ] The "Turn your phone" screen
- [ ] Fullscreen and landscape lock where the browser has them
- [ ] Otherwise draw the whole game sideways, and turn back when the phone turns by itself
- [ ] Safe areas around the notch
- [ ] Wake lock during a shift
- [ ] The phone fixes: no zoom on tap, no pull to refresh, no selected text

**Done when** a shift works on Android, on an iPhone, and on an iPhone with rotation lock.

### 22. Guide the first customer in 1-1

- [ ] Five steps with one tap hand at a time, as in the [system design](system-design.md#learning-a-new-step)
- [ ] The clock and the meter stand still until the customer waves
- [ ] Only until the stage has a star
- [ ] The hand never points at the right number

**Done when** someone who has never seen the game finishes the first customer without help.

### 23. Offer help after two fails

- [ ] Count fails in a row for each stage
- [ ] No timer, or patience and shift 1.5 times as long
- [ ] For one shift, with normal stars, and the player can say no

**Done when** a stopped shift changes nothing in the count.

### 24. Fit the game to tablets

- [ ] The 640 wide layout, drawn larger until it fills the width
- [ ] More sky and counter. Customers keep their phone size.
- [ ] All World 1 screens at 1024 x 768 and 1180 x 820

**Done when** nothing is stretched, cut off or left empty on a real tablet.

### 25. Add all sounds and music

- [ ] Every World 1 effect from the sound design
- [ ] The sequencer with `warung`, `map` and `night`
- [ ] The tempo follows the queue, not the clock
- [ ] The line about silent mode, only on an iPhone

**Done when** the game is pleasant for 15 minutes, and complete with the sound off.

### 26. Show messages and the rest reminder

- [ ] The two messages that solo needs: stars cannot be saved, and a damaged save
- [ ] The rest reminder after 30 minutes, on the map only, never stored

**Done when** neither ever appears during a shift.

### 27. Play without internet

- [ ] A service worker for the title, the map, World 1 and the font
- [ ] It never answers `/api`, `/auth` or `/ws`
- [ ] A new version starts at the next visit, never in a shift
- [ ] The manifest, the icons and the link preview
- [ ] `bun run preview`

**Done when** the game opens and plays in flight mode after one visit, on Android and iPhone.

### 28. Add the dev panel and the playtest log

- [ ] Right and wrong answers, finish with 0 to 3 stars, unlock all stages
- [ ] The seed and frames per second
- [ ] The log from [the playtest plan](playtest-plan.md), only with `?playtest=1`, only in memory
- [ ] The production build has no dev panel

**Done when** a playtest file holds no name and nothing about the device.

### 29. Deploy previews and production

[The release plan](release-plan.md). Needs a Cloudflare account.

- [ ] `alchemy.run.ts` with a Worker that only serves files
- [ ] A preview for each pull request, with the label "Uji coba", not listed by search engines
- [ ] Production from `master` only
- [ ] The privacy page at `/privasi`

**Done when** a merged change is online without a manual step, and going back to the last version is tested.

### 30. Test whole shifts and check access for everyone

- [ ] Playwright plays 1-1 from the title to the map, and one failed shift
- [ ] Saves survive a reload
- [ ] CI fails above 100 KB of gzipped JavaScript for 1-1
- [ ] Focus rings, labels for screen readers, reduced motion, and no meaning by color only

**Done when** CI runs all of it on every pull request.

### 31. Run the World 1 playtest

- [ ] 6 to 8 children, as in the playtest plan
- [ ] The results in a new project doc, without names
- [ ] Change the stage table where fewer than 40% or more than 80% reach the target

**Done when** there is a clear answer: start step 2, or change World 1 first.
