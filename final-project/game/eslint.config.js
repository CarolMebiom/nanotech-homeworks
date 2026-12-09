import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default [
  js.configs.recommended,
  prettier,
  { ignores: ["**/*.html"] },
  { languageOptions: { globals: { ...globals.browser } } },
];
