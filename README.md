# Laris Manis

**Bantu Nenek, Jadi Jagoan Warung!**

A web game for children aged 7 to 10. They help their grandma run her warung and do the math themselves, because the register never adds anything up. It plays alone, or later with a friend online.

This repo holds the finished design and step 0, a renderer test. The game page itself is still empty. [Local development](docs/local-development.md) says how to run it.

## Documents

| Read | For |
|---|---|
| [Game proposal](docs/game-proposal.md) | The rules of the game, the story, the worlds and what comes first |
| [Tech stack](docs/tech-stack.md) | Tools, project structure and build order |
| [System design](docs/system-design.md) | Game rules as code, solo play, accounts, co-op and the API |
| [Database design](docs/database-design.md) | Everything the game stores |
| [Design system](docs/design-system.md) | Screens, parts and art rules |
| [Design source](design/README.md) | Rules, sizes, drawings and pictures of every solo screen in all six worlds |
| [Sound design](docs/sound-design.md) | Every effect and music track |
| [Local development](docs/local-development.md) | How to run and test the game |
| [Formal verification](docs/formal-verification.md) | What the TLA+ models in [`specs/`](specs) check |
| [Release plan](docs/release-plan.md) | Previews, production and what to watch |
| [Playtest plan](docs/playtest-plan.md) | How to test with children |
| [Privacy and consent](docs/privacy-and-consent.md) | Texts for parents and the risk assessment |
| [Issues for steps 0 and 1](docs/issues-step-0-and-1.md) | A first breakdown of the work |

## Check the models

```sh
bunx everystate@0.4.14 test specs/suite.json
```

All 12 checks must pass.
