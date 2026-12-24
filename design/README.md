# World 1 design source

A copy of the World 1 part of the Laris Manis design system, taken on 24 December 2026. The original is a [private artifact](https://claude.ai/artifact/AB8btVa5Hz1VAEA56ev4yQ), so build from this folder.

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
- `rules.md`, `art.json` and `bundle.js` also cover Worlds 2 to 6. Step 1 needs only the parts in `parts/`.
- Some art in `art.json` has slots such as `{{p.brow}}`, or is one layer of a figure. The function that draws it in `bundle.js` shows how the layers fit together.
- Some pictures also show looks from later worlds, such as customers in `Customer`. World 1 uses only `ibu`, `kid` and `bapak`.
- The pictures were taken with reduced motion on.
- The rules of the game come from [`docs/`](../docs). When a mockup and a document differ on a rule, the document wins.
