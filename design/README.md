# Design source

A copy of the solo screens of all six worlds from the Laris Manis design system, taken on 25 December 2026. The original is a [private artifact](https://claude.ai/artifact/AB8btVa5Hz1VAEA56ev4yQ), so build from this folder.

| Read | For |
|---|---|
| [`rules.md`](rules.md) | Layout sizes, motion times, colors, wording and art rules |
| `pictures/<Part>.webp` | What a part or screen must look like, in all its states |
| `parts/<Part>/README.md` | How that part behaves |
| `parts/<Part>/preview.html` | The same part live. Open it in a browser, straight from disk. |
| [`tokens.json`](tokens.json), [`tokens.css`](tokens.css) | Every value, and the same values as CSS variables |
| [`bundle.css`](bundle.css) | Class rules that the game reuses |
| [`art.json`](art.json) | SVG drawings by name. Colors are variables from `tokens.css`. |
| [`bundle.js`](bundle.js) | The React mockup of every part. Find exact text and positions here, such as `function StageCard`. |
| [`fonts/`](fonts) | Grandstander and its license |

- The game uses Solid. `bundle.js` and `lib/` are for looking things up and never ship.
- The parts for accounts and co-op are not copied yet. `bundle.js` already holds them.
- `docs/design-system.md` lists which parts belong to which world.
- Some art in `art.json` has slots such as `{{p.brow}}`, or is one layer of a figure. The function that draws it in `bundle.js` shows how the layers fit together.
- `parts/Customer/README.md` says in which world each customer first comes.
- The pictures were taken with reduced motion on.
- The rules of the game come from [`docs/`](../docs). When a mockup and a document differ on a rule, the document wins.
