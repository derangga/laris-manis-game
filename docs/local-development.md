# Laris Manis: local development

Draft 7, 1 January 2027. The solo game is built, and this is the guide to run and test it. The Worker and D1 run, for step 2, sign-in and the cloud save. A parent signs in and out from the title and the settings, and agrees to the consent text. The game sends the stars to the account, and a parent deletes the account with **Hapus akun**. What needs the Room is step 3, co-op. Section 9 lists what is left to build.

## 1. The goal

The whole game runs on your computer. You need no Cloudflare account, Google account or Docker. After the first install, you need no internet.

There are two ways to run it:

| Command | Starts | Use it for |
|---|---|---|
| `bun run dev:solo` | The client only | Solo play, art, sound, game rules |
| `bun run dev` | Client, Worker and D1, and the Room with co-op | Sign-in, the cloud save and co-op |

I tested this setup on 23 December 2026 with a similar project, using Alchemy `2.0.0-beta.88` and Vite. With no Cloudflare account, the client, Worker, Durable Objects and D1 all started, and a dev sign-in worked.

## 2. What runs where

```
your browser
  -> Vite, localhost:5173              the client, with hot reload
    -> /api, /auth and /ws go to
      -> Worker, localhost:1337        in workerd, the runtime Cloudflare uses
        -> Room objects                local SQLite files, with co-op
        -> D1                          a local SQLite file
```

The browser only opens `localhost:5173`. The client and API then share one address, as in production, so cookies work the same way.

| Part | Same as production? |
|---|---|
| Worker, Rooms, sockets, alarms | Yes, they run in workerd |
| D1 | Same SQL, stored in a local file |
| Google sign-in | Replaced by a dev sign-in. Real Google is optional. |
| Daily cleanup | Not run on a schedule, as only production has one. A test covers it. |
| Network delay | None, so use the delay setting in section 6 |

## 3. Set up

You need Git and Nix. Nix installs the right version of every other tool. Without Nix, install the Bun version named in `package.json`.

Nix must have flakes turned on, and the official installer leaves them off. Add this line to `~/.config/nix/nix.conf`: `experimental-features = nix-command flakes`.

1. Get the code and open the tools:

   ```sh
   git clone https://github.com/derangga/laris-manis-game
   cd laris-manis-game
   nix develop
   ```

2. Install the packages and copy the settings file:

   ```sh
   bun install
   cp .env.example .env
   ```

   If your age key is in `.sops.yaml`, copy `.enc.env` instead. It has the same settings with the secrets encrypted, see section 4.

3. Start the game:

   ```sh
   bun run dev
   ```

4. Open `http://localhost:5173`.

The models and pictures are in the repo, so you need no art program to run the game. To change one you need Blender, see [the 3D look](../design/3d/warung-look-3/README.md). Icons and other small drawings are SVG paths in `packages/art`. Save a change there and the page updates.

## 4. Settings

`.env` is ignored by Git. The example file works without changes.

The secrets (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `COOKIE_KEY`) are also committed, encrypted with [sops](https://getsops.io), in `.enc.env`. With an age key at `~/.config/sops/age/keys.txt` that `.sops.yaml` lists:

- `cp .enc.env .env`, then `bun run dev` and `bun run dev:lan` decrypt the secrets in memory. Nothing decrypted is written to disk.
- To change a secret, run `nix develop -c sops .enc.env` and copy it again. The copy replaces what you changed in `.env`.
- Never type a secret into `.enc.env` with an ordinary editor, as the repository is public. `bun run test` fails if one is in plain text.
- A new setting goes in both `.env.example` and `.enc.env`.

| Name | Local value | What it does |
|---|---|---|
| `DEV_AUTH` | `true` | Turns on dev sign-in. It works only in local dev. |
| `APP_ORIGIN` | `http://localhost:5173` | Addresses the Worker takes changes from. Separate several with commas. Without it, only the Worker's own address. The web build uses the first `https` one for the link preview. |
| `SESSION_COOKIE_SECURE` | `false` | Local pages use HTTP, so the cookie cannot be `Secure` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Empty, or encrypted | Fill in only to test real Google sign-in |
| `COOKIE_KEY` | Empty | Signs the sign-in cookie, at least 32 bytes. Make one with `openssl rand -base64 32`. Google sign-in needs all three. Without one of them it answers "try again", and dev sign-in still works. |
| `RECONNECT_SECONDS` | `30` | Co-op. How long a paused room waits. Lower it to test Oyen faster. |
| `ROOM_IDLE_SECONDS` | `600` | Co-op. How long an unused room stays open |
| `ALCHEMY_TELEMETRY_DISABLED` | `1` | Stops Alchemy from sending usage data |

A deployed Worker has no `/auth/dev` route, even if someone sets `DEV_AUTH` by mistake. A test checks this.

## 5. Try each part

### Solo play

1. Run `bun run dev:solo`.
2. Open `http://localhost:5173` and tap Main. The opening plays, because no child is chosen yet.
3. Choose Bimo or Tala and check that the map shows the same child.
4. Finish stage 1-1 and check that 1-2 opens. The first customer must be guided, with the clock standing still.
5. Reload the page and tap Main. The opening must not play again, and the child and the stars must still be there.

To see the opening again, tap the face on the map and then "Lihat cerita", or delete `larismanis.save` in the browser tools.

### Sign-in and the cloud save

1. Run `bun run dev`.
2. Sign in with dev sign-in as `ibu-bimo` and agree to the consent text.
3. Finish stage 1-1.
4. In a private window, sign in as `ibu-bimo` again. The star on 1-1 must be there.
5. Sign out. The stars must be gone from that window, and still there in the first one.

Dev sign-in uses the name to find the parent, so the same name opens the same account again. The game has no button for it. Run this in the console of the page, then reload and open **Untuk orang tua**:

```js
await fetch("/auth/dev", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ name: "ibu-bimo" }),
});
// The game asks the server only with this mark.
localStorage.setItem("larismanis.account", "1");
```

### Two players on one computer

This comes with co-op, step 3.

Each player needs a separate browser session. Use a normal window and a private window. A private window starts without a save, so skip the opening and choose a child there first.

1. Run `bun run dev`.
2. In the normal window, sign in with dev sign-in as `ibu-bimo` and create a profile.
3. In the private window, sign in as `ibu-tala` and create a profile.
4. In the first window, choose a stage and tap Play together. Copy the room code.
5. In the second window, enter the code.
6. In the first window, accept the friend.
7. Choose a job in each window and tap Ready.

`bun run db:seed` also creates both parents, with Bimo at 2-3 and Tala at 1-2. Use it to test the co-op progress rule.

### Problems we expect

"No internet" and "A damaged save" apply now or with sign-in. The other rows need co-op.

| To test | Do this |
|---|---|
| A short disconnect | Close one window and open the room again within 30 seconds |
| Oyen taking over | Keep one window closed for more than 30 seconds |
| A player who leaves | Tap pause and Keluar in one window during a shift. Oyen must take over at once. Then do it as the host: the code must close after the result. |
| Coming back to an invite | Open `/gabung/` and the code in a window that is signed out. After sign-in and a new profile, the host must see the knock. |
| No internet | Run `bun run preview`, open the game once, stop the server and reload. Solo must still work. The service worker is off in `bun run dev`, because it would hide your changes. |
| Both players gone | Close both windows for more than 30 seconds, then open one. The shift must still be paused. |
| A host who shares the link | Close the host's window for a minute before the friend joins. The code must still work. |
| A tap that is sent twice | Add a long message delay in the dev panel, enter a wrong total, then go offline and online. It must count as one mistake. |
| A Room that lost its memory | Do nothing for 15 seconds during a shift, then continue |
| D1 being down | Turn on "Fail D1" in the dev panel and finish a shift. The stars must arrive after you turn it off. |
| A damaged save | Change `larismanis.save` in the browser tools and reload. The game must start fresh, with the opening. |

## 6. Dev tools in the game

These exist only in local dev. The production build leaves them out.

**Open any stage directly:**

```
http://localhost:5173/dev/shift?stage=1-3&seed=42&speed=4
```

| Option | Does |
|---|---|
| `stage` | Opens a stage without unlocking it |
| `child=bimo` | Puts Bimo behind the counter in place of Tala |
| `seed` | Gives the same customers and prices each time. Add it to every bug report. |
| `speed` | Runs time faster or slower |
| `timer=off` | Turns on no-timer mode |
| `guide=on` | Makes the first customer a guided one, in a stage that has a guide (1-1, 2-1, 3-1, 3-3, 4-1, 4-3, 4-4, 5-1 and 5-2) |

**Dev panel**, opened and closed with the `` ` `` key on every screen of the game, and on
`/dev/shift`. A button that means nothing on the screen is disabled.

- fill in the right or a wrong answer (the OK button stays yours)
- finish the shift with 0, 1, 2 or 3 stars, saved as a played one
- on the map, open all stages until the next reload; the save does not change
- show frames per second and the seed

Step 3 adds a delay to socket messages (such as 300 ms), a D1 failure, and the Room's sequence
number.

**Village page:** `http://localhost:5173/dev/village` shows World 1 by itself, with the phone test. To change the model, see `design/3d/warung-look-3/README.md`.

**WebGPU against WebGL2:** the village page draws with WebGPU at `/dev/village?gpu=webgpu`. No player downloads it. Two options make the work heavier for both, as at the normal load they may just reach the limit of the screen:

- `pixels=4` draws that many pixels for each point.
- `copies=20` draws everyone and everything on the counter that many times in the same place.

To compare them on an Android phone:

1. Run `bun run phone-test`, connect the phone by USB, and forward port 5173 in `chrome://inspect#devices` on the computer. WebGPU needs `localhost` or HTTPS, so the Wi-Fi address does not work.
2. Open `http://localhost:5173/dev/village?pixels=3` on the phone. Raise the number until the page shows less than about 45 fps.
3. With that number, run the phone test four times: WebGL2, WebGPU, WebGPU, WebGL2. Copy each report.
4. Let the phone cool, and do steps 2 and 3 again with `copies`.

[3d-webgpu-plan.md](3d-webgpu-plan.md) says which result decides what.

**Sound page:** `http://localhost:5173/dev/sound` has a button for each effect, and the switches for effects and music.

**Art page:** `http://localhost:5173/dev/art` shows every item and character side by side, so you can see if one does not match the others.

## 7. Test on a real phone

Test on phones from step 0. A fast laptop hides slow drawing and small buttons.

For the phone test, run `bun run phone-test` instead of `dev` or `dev:lan`, then connect the phone as below and open `/dev/village`. It serves a minified build on port 5173, so the load time means something. It already serves your Wi-Fi network, so skip `dev:lan` in the table. The `dev` server does not minify, so its load time says nothing about the game.

| Phone | How | Good to know |
|---|---|---|
| Android, by USB | Run `adb reverse tcp:5173 tcp:5173`, then open `http://localhost:5173` on the phone | The best option. The phone treats `localhost` as secure, so wake lock works. |
| Any phone, same Wi-Fi | Run `bun run dev:lan`, then open your computer's address on the phone, such as `http://192.168.1.20:5173` | Add that address to `APP_ORIGIN`. Wake lock and the installed app do not work over plain HTTP. |
| iPhone, all features | Run a tunnel, such as `cloudflared tunnel --url http://localhost:5173` | Gives an HTTPS address, but needs internet. Add it to `APP_ORIGIN`. Anyone with the address can open your dev server, so stop the tunnel when you finish. |

## 8. Commands

All commands in this table exist, except `db:seed` and `verify:runs`, which come with co-op.

| Command | Does |
|---|---|
| `bun run dev:solo` | Starts only the client |
| `bun run dev` | Starts the whole game |
| `bun run dev:lan` | Same as `dev`, and other devices on your network can connect |
| `bun run build` | Builds the client for production |
| `bun run phone-test` | Builds and serves a minified client with the dev pages, for the phone test |
| `bun run size` | After `build`, fails if stage 1-1 needs more than 112 KB of gzipped JavaScript, stage 2-1 more than 140 KB, stage 3-1 more than 145 KB, stage 4-1 more than 162 KB, stage 5-1 more than 172 KB, or stage 6-1 more than 160 KB, or if a 3D model is over its limit: 600 KB gzipped for the village, 560 KB for the two files of the market together, 360 KB each for the bakery, the minimarket and the hypermarket, 260 KB each for the people of the first two and of the branches, 300 KB for those of the hypermarket, 160 KB for the shop of each city, and 200 KB for any other. It also fails if a picture of the story, the choice, the title or a badge is over 220 KB, or 300 KB for its large size |
| `bun run preview` | Serves the production build of the client, with the service worker |
| `bun run test` | Runs tests for the rules, Worker and Room |
| `bun run test:e2e` | Builds the client and plays the game in Chromium and WebKit with Playwright |
| `bun run verify` | Checks the TLA+ models in `specs/`, and that the account code follows its model. Needs `nix develop`, takes about four minutes. See [formal verification](formal-verification.md). |
| `bun run verify:runs` | Checks that recorded test runs of the Room match the models. Step 3. |
| `bun run typecheck` | Checks types |
| `bun run lint` | Checks code rules and formatting |
| `bun run format` | Formats the code |
| `bun run db:seed` | Adds the sample parents and children. Step 3. |
| `bun run db:reset` | Deletes all local D1 and Room data |

`bun run test` needs no running server. It uses in-memory services and a test clock, so a 2-minute shift takes milliseconds.

`bun run test:e2e` needs its browsers. Install them once, and again when `@playwright/test` changes version:

```sh
bunx playwright install chromium webkit
```

The install also removes older Playwright browsers that no project uses; set `PLAYWRIGHT_SKIP_BROWSER_GC=1` to keep them.

The test run builds the client into `apps/web/dist-e2e` and serves it on port 5184. It also starts the Worker on port 1347, with an empty database of its own in `.alchemy/e2e`. A running `bun run dev` and its database are left alone. CI does not run these tests, because many WebKit tests time out on the GitHub runner, so run them before a deploy.

### Add an API endpoint

1. Define the endpoint and its errors in `packages/protocol`.
2. Run `bun run typecheck`. It fails in the Worker, because the handler is missing.
3. Write the handler in `apps/worker`.
4. Call it through `LarisClient` in `apps/web/src/account/client.ts`, and run it with `run`, which takes an `ApiCall`. The type check then names each error you still need to handle.
5. Test the handler and the derived client together with `bun run test`. No server is needed.

Never write a `fetch` call or a response type by hand.

### If something goes wrong

| What you see | Try this |
|---|---|
| The port is already in use | Stop the other `bun run dev` |
| Both windows show the same player | Use a private window for the second player |
| The socket closes with 403 | Add the page's address to `APP_ORIGIN` and restart |
| You sign in, but you are still signed out | Check that `SESSION_COOKIE_SECURE` is `false` |
| A database table is missing | Restart `bun run dev`, or run `bun run db:reset` |
| No sound on iPhone | Turn off silent mode, then tap the screen once |

## 9. What to build

Steps 0 and 1, the renderer test and the solo game, are built.

### Step 2: sign-in and the cloud save

- [x] `packages/protocol` with the JSON routes of the contract for accounts, before any handler or screen. `SignedIn` and `dev.ts` came with dev sign-in.
- [x] Lint rules: no hand-written `fetch` to our API, and no imports between `apps/web` and `apps/worker`
- [x] `bun run dev` with the Worker and D1, and `db:reset`
- [x] Dev sign-in, and the test that it does not exist when deployed
- [x] Playwright tests with a Worker and a local database

Finished when a star earned in one browser appears in a second one, with no internet and no Cloudflare account.

### Step 3: co-op

- [ ] `everystate test specs/suite.json` in CI, before the Room is written
- [ ] The room messages in `packages/protocol`
- [ ] The Room in `bun run dev`
- [ ] `db:seed`
- [ ] Message delay and D1 failure in the dev panel
- [ ] Playwright test with two players, one disconnect and Oyen taking over
- [ ] `bun run verify:runs` on the logs of the Room and Playwright tests

Finished when two windows can complete a shift with no internet and no Cloudflare account.

### Rules that keep local dev working

- Do not load fonts, scripts or build plugins from another website. Install them as packages. The Paraglide message plugin loads from a website in its usual setup, so point it to the installed package.
- Every outside service needs a local version before other code uses it.
- CI follows section 3 on a clean machine, so a missing step fails there first.
