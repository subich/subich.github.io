import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["_site/", "node_modules/", "vendor/", ".jekyll-cache/"],
  },
  js.configs.recommended,
  {
    // The site's scripts load as classic <script> tags in the browser
    files: ["assets/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: globals.browser,
    },
  },
  {
    files: ["*.mjs"],
    languageOptions: {
      sourceType: "module",
      globals: globals.node,
    },
  },
];
