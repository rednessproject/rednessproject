import { defineConfig } from "oxfmt";

export default defineConfig({
  bracketSpacing: true,
  singleQuote: false,
  jsxSingleQuote: false,
  printWidth: 80,
  ignorePatterns: [
    ".yarn",
    "**/routeTree.gen.ts",
    // Written by apps/web/scripts/atproto/gen-types.ts.
    "apps/web/src/data/lexicon.gen.ts",
    // Written by apps/web/scripts/atproto in JSON.stringify layout.
    "atproto/records",
    "atproto/index",
  ],
  sortImports: {
    newlinesBetween: true,
    customGroups: [
      {
        groupName: "redness",
        elementNamePattern: ["@redness/**"],
      },
    ],
    groups: [
      ["builtin", "external", "redness"],
      [
        "type-internal",
        "value-internal",
        "type-sibling",
        "value-sibling",
        "value-parent",
        "type-parent",
        "type-index",
        "value-index",
        "unknown",
      ],
      ["style"],
    ],
  },
});
