import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

// The same rules as damdaman-games, so that both read alike.
export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  categories: { correctness: "error" },
  ignorePatterns: [
    ...cloudflare.ignorePatterns,
    "**/dist/**",
    "**/dist-e2e/**",
    "apps/web/src/paraglide/**",
    "design/**",
    "promo/**",
    "specs/**",
    "docs/**",
    ".alchemy/**",
    ".claude/**",
    // Copied code, kept close to its source.
    "tools/oxlint/anti-slop/**",
    "apps/web/src/sound/zzfx.ts",
  ],
  jsPlugins: [
    { name: "anti-slop", specifier: "./tools/oxlint/anti-slop/index.ts" },
    { name: "anti-slop-effect", specifier: "./tools/oxlint/anti-slop/effect/index.ts" },
    { name: "laris", specifier: "./tools/oxlint/laris/index.ts" },
  ],
  rules: {
    // The web app is Solid. The preset's React rules read `class`, refs and Solid's effects as React mistakes.
    ...Object.fromEntries(
      Object.keys(cloudflare.rules ?? {})
        .filter((rule) => rule.startsWith("react/"))
        .map((rule) => [rule, "off"]),
    ),
    // The anti-slop rules the preset leaves out. The rest of anti-slop runs as `quality/*`.
    "anti-slop/no-module-mocking": "error",
    // Stricter in damdaman-games, which has Effect Schema. Here a named type guard may use it.
    "anti-slop/no-runtime-typeof": ["error", { allowInTypeGuards: true }],
    "anti-slop/no-shape-in-symbol-names": "error",
    "anti-slop/no-unknown-parameters": "error",
    "anti-slop-effect/no-manual-effect-error-tag": "error",
    "anti-slop-effect/no-manual-tag-comparison": "error",
    "anti-slop-effect/no-manual-tagged-construction": "error",
    "anti-slop-effect/no-service-constructor-imports": "error",
    "anti-slop-effect/prefer-effect-match": "error",
    "no-nested-ternary": "error",
    curly: "error",
    // Effect and Alchemy are made for `import * as`, and a screen reads a whole file of drawings by its name.
    "import/no-namespace": "off",
    // role="img" labels drawings built from SVG and canvas, and role="group" a set of buttons that is no form.
    "jsx-a11y/prefer-tag-over-role": "off",
  },
  overrides: [
    {
      // The rule looks for `htmlFor`. Solid writes the attribute as `for`.
      files: ["apps/web/src/**/*.tsx"],
      rules: { "jsx-a11y/label-has-associated-control": "off" },
    },
    {
      // Tests build saves, clocks and fakes from literals, and keep small helpers beside the case that uses them.
      files: ["**/*.test.ts", "apps/web/test/**", "e2e/**"],
      rules: {
        "quality/no-chained-type-assertions": "off",
        "quality/no-known-value-widening": "off",
        "quality/no-unknown-returns": "off",
        "quality/no-unsafe-dictionary-type": "off",
        "typescript/no-non-null-assertion": "off",
        "typescript/no-unsafe-type-assertion": "off",
        "unicorn/consistent-function-scoping": "off",
      },
    },
    {
      // The one place that reads an unknown save. It is written by hand, because a schema library costs more
      // bytes than stage 1-1 has left.
      files: ["apps/web/src/save/check.ts"],
      rules: {
        "anti-slop/no-runtime-typeof": "off",
        "anti-slop/no-unknown-parameters": "off",
        "quality/no-object-parameters": "off",
        "quality/no-unsafe-dictionary-type": "off",
        "typescript/no-unsafe-type-assertion": "off",
      },
    },
    {
      // The rule takes the fill() of a canvas for the one of an array.
      files: ["packages/renderer/src/paint.ts"],
      rules: { "unicorn/no-array-fill-with-reference-type": "off" },
    },
    {
      // It prints its answer.
      files: ["scripts/**", "apps/web/test/conform.ts"],
      rules: { "no-console": "off" },
    },
    {
      files: ["packages/game/**", "packages/renderer/**", "packages/art/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                regex: "^@laris/",
                message: "game, renderer and art import nothing from the workspace.",
              },
              {
                regex: String.raw`^\.\.?/(.*/)?[^/.]+/src(/|$)`,
                message: "game, renderer and art import nothing from outside their package.",
              },
            ],
          },
        ],
      },
    },
    {
      // The two sides share code only through game and protocol.
      files: ["apps/web/**"],
      rules: {
        "laris/no-api-fetch": "error",
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                regex: String.raw`^(@laris/worker|(\.\.?/)+(apps/)?worker/)`,
                message: "apps/web and apps/worker never import each other.",
              },
            ],
          },
        ],
      },
    },
    {
      files: ["apps/worker/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                regex: String.raw`^(@laris/web|(\.\.?/)+(apps/)?web/)`,
                message: "apps/web and apps/worker never import each other.",
              },
            ],
          },
        ],
      },
    },
    {
      // Its code goes to the browser.
      files: ["packages/protocol/**"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            patterns: [
              {
                // The last two take back a ".." that "!./**" would let through.
                group: [
                  "*",
                  "!effect",
                  "!effect/**",
                  "!@laris/game",
                  "!@laris/game/**",
                  "!./**",
                  "**/..",
                  "**/../**",
                ],
                message: "protocol imports only effect and @laris/game.",
              },
            ],
          },
        ],
      },
    },
    {
      // Only a test may use both sides.
      files: ["apps/**/*.test.ts", "apps/worker/test/**"],
      rules: { "no-restricted-imports": "off" },
    },
  ],
});
