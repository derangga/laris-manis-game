import { expect, test } from "bun:test";
import { afterCard } from "./loading-screen";

const script = '<script type="module" crossorigin src="/assets/index-a.js"></script>';
const style = '<link rel="stylesheet" crossorigin href="/assets/index-b.css">';

test("the built tags move after the loading screen, the stylesheet first", () => {
  const html = `<head>\n    ${script}\n    ${style}\n  </head>\n<body>\n<script>card()</script>\n</body>`;
  expect(afterCard(html)).toBe(
    `<head>\n  </head>\n<body>\n<script>card()</script>\n    ${style}\n    ${script}\n</body>`,
  );
});

test("a build without an entry script fails", () => {
  expect(() => afterCard(`<head>${style}</head><body></body>`)).toThrow("entry script");
});
