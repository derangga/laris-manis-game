# Laris Manis

**Bantu Nenek, jadi Jagoan Warung!** (Help Grandma and become the star of the shop!)

Laris Manis is a web game that helps children aged 7 to 10 practice math. They run a shop for Nenek, their grandma. The cash register never adds anything up, so the children do the math themselves.

The game is in 3D and in Indonesian. It runs in the browser on a phone, a tablet, or a computer.

## The six worlds

Each world has four stages. A story connects the worlds, from Nenek's small warung to her shops in four cities.

| World | Shop | What children practice |
|---|---|---|
| 1 | Warung, a small neighborhood shop | Adding prices |
| 2 | Market stall | Giving change |
| 3 | Bakery | Multiplying, and packing boxes of 10 |
| 4 | Minimarket | Finding a missing price, and serving two queues |
| 5 | Hypermarket | Discounts, and "buy two, get one free" |
| 6 | Branches in four cities | Percentages, and counting in tens |

After a child opens a world for the first time, it also works without internet.

## What is ready

- **Playing alone** is built, and we will release it first.
- **Sign-in and a cloud save** come next. A parent signs in with Google, and the stars follow the child to another phone. They are designed, but players cannot use them yet. Until then, the stars stay in the browser on that device.
- **Playing with a friend online** comes after that. It is designed but not built.

## Run the game on your computer

You need [Bun](https://bun.sh). `package.json` names the version. If you use Nix, `nix develop` installs it for you.

1. Install the packages:

   ```sh
   bun install
   ```

2. Copy the settings file. It works without changes.

   ```sh
   cp .env.example .env
   ```

   If your age key is listed in `.sops.yaml`, run `cp .enc.env .env` instead. `bun run dev` then decrypts the secrets with [sops](https://getsops.io), which needs Nix or your own copy of sops. See [local development](docs/local-development.md), section 4.

3. Start the game:

   ```sh
   bun run dev
   ```

4. Open `http://localhost:5173`.

To run the tests or play on a phone, read [local development](docs/local-development.md).

## Documents

To work on the game:

| Read | To learn |
|---|---|
| [Local development](docs/local-development.md) | How to run and test the game |
| [Tech stack](docs/tech-stack.md) | Which tools we use and why, and where the code is |
| [System design](docs/system-design.md) | The rules of the game, and the plans for sign-in and online play |
| [WebGPU test](docs/3d-webgpu-plan.md) | How we will choose between two ways to draw the game |

To change how it looks, sounds, or reads:

| Read | To learn |
|---|---|
| [Game story](docs/game-story.md) | The story, the characters, and the script |
| [Design system](docs/design-system.md) | What we decided for the screens of each world |
| [Design source](design/README.md) | The colors, sizes, and art rules, and how we make the 3D models |
| [Sound design](docs/sound-design.md) | Every sound effect and music track |

To test and release it:

| Read | To learn |
|---|---|
| [Playtest plan](docs/playtest-plan.md) | How to test the game with children |
| [Release plan](docs/release-plan.md) | How a change reaches players |
| [Privacy and consent](docs/privacy-and-consent.md) | What we tell parents, the terms, and the risk assessment |

For sign-in, the cloud save and online play, which players cannot use yet:

| Read | To learn |
|---|---|
| [Database design](docs/database-design.md) | What the game will store |
| [Formal verification](docs/formal-verification.md) | How we check the design of online play for mistakes before we build it |

To check that design, run this command. All 12 checks must pass.

```sh
bunx everystate@0.4.14 test specs/suite.json
```
