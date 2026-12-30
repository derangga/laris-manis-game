# Laris Manis

**Bantu Nenek, jadi Jagoan Warung!**

A web game for children aged 7 to 10. They help their grandma run her warung and do the math themselves, because the register never adds anything up. It plays alone, or later with a friend online.

The solo game is built: a story, six worlds with four stages each, and an ending, all in 3D. Co-op and accounts come next. [Local development](docs/local-development.md) says how to run it.

## Documents

| Read | For |
|---|---|
| [Game story](docs/game-story.md) | The story, the characters and the script |
| [Tech stack](docs/tech-stack.md) | Tools, project structure and build order |
| [System design](docs/system-design.md) | The rules of the game as code, solo play, accounts, co-op and the API |
| [Database design](docs/database-design.md) | Everything the game stores |
| [Design system](docs/design-system.md) | Screens, parts and art rules |
| [Design source](design/README.md) | Design rules, the values of the colors and sizes, and the 3D models with their scripts |
| [Sound design](docs/sound-design.md) | Every effect and music track |
| [Local development](docs/local-development.md) | How to run and test the game |
| [Formal verification](docs/formal-verification.md) | What the TLA+ models in [`specs/`](specs) check |
| [Release plan](docs/release-plan.md) | Previews, production and what to watch |
| [Playtest plan](docs/playtest-plan.md) | How to test with children |
| [Privacy and consent](docs/privacy-and-consent.md) | Texts for parents and the risk assessment |
| [WebGPU test](docs/3d-webgpu-plan.md) | How we decide between WebGPU and WebGL2. It waits for the runs on two phones. |

## Check the models

```sh
bunx everystate@0.4.14 test specs/suite.json
```

All 12 checks must pass.
