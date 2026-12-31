# Design source

| Read | For |
|---|---|
| [`rules.md`](rules.md) | Layout sizes, motion times, colors, wording and art rules |
| [`tokens.json`](tokens.json) | Every color and size. `apps/web/src/ui/tokens.css` and `packages/art` hold the ones that the game reads, and a test compares the colors. |
| [`3d/warung-look-3`](3d/warung-look-3/README.md) | The 3D look: the models, the scripts that make them and every picture of the game, and how to run them |
| [`fonts/`](fonts) | Grandstander and its license. The 3D scripts write signs with it. |

The first design was a flat 2D mockup of every screen. It is no longer in this folder. The original is a [private artifact](https://claude.ai/artifact/AB8btVa5Hz1VAEA56ev4yQ), which also has the screens for accounts and co-op that are not built yet. "The mockup" in a comment of the code means that one.

The rules of the game come from [`docs/`](../docs). When a design and a document differ on a rule, the document wins.
