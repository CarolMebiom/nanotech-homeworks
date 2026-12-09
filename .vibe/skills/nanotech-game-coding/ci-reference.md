# CI/CD reference (use verbatim)

All tooling lives inside `final-project/game/` except the workflows, which live at the repo
root. Node 20.

## package.json

```json
{
  "name": "nano-kill-switch",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "lint": "eslint .",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "serve": "npx serve ."
  },
  "devDependencies": {
    "@eslint/js": "^9",
    "eslint": "^9",
    "eslint-config-prettier": "^9",
    "globals": "^15",
    "jsdom": "^24",
    "prettier": "^3",
    "vitest": "^2"
  }
}
```

## eslint.config.js

```js
import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import globals from "globals";

export default [
  js.configs.recommended,
  prettier,
  { ignores: ["**/*.html"] },
  { languageOptions: { globals: { ...globals.browser } } },
];
```

## .prettierrc

```json
{
  "printWidth": 100,
  "semi": true,
  "singleQuote": false,
  "trailingComma": "es5"
}
```

## vitest.config.js

```js
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "jsdom" },
});
```

## .github/workflows/ci.yml

```yaml
name: CI

on:
  pull_request:
    paths: ["final-project/game/**", ".github/workflows/ci.yml"]
  push:
    branches: [main]
    paths: ["final-project/game/**", ".github/workflows/ci.yml"]

jobs:
  check:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: final-project/game
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: final-project/game/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm run format:check
      - run: npm test
```

## .github/workflows/deploy.yml

```yaml
name: Deploy game to GitHub Pages

on:
  push:
    branches: [main]
    paths: ["final-project/game/**", ".github/workflows/deploy.yml"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./final-project/game
      - id: deployment
        uses: actions/deploy-pages@v4
```

One manual step, done once by Carolina: repository Settings → Pages → Source: GitHub
Actions.
