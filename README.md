# subich.dev

Stefan Subich's personal site, built with Jekyll and hosted on GitHub Pages.

## Run it locally

```bash
mise install
mise exec -- bundle install
mise exec -- bundle exec jekyll serve
```

The site is then at <http://127.0.0.1:4000/>.

## Checks

Every pull request and every push to `main` runs the CI workflow in
`.github/workflows/ci.yml`. Run the same checks locally before you push:

```bash
npm install           # once, for Prettier, ESLint and Stylelint
npm run format        # rewrite files in the house style (Prettier)
npm run format:check  # what CI runs: fails if anything needs formatting
npm run lint          # ESLint for assets/js, Stylelint for the SCSS
npm test              # Jekyll build with the github-pages gem, then html-proofer
```

`npm test` needs the Ruby setup above. It builds `_site/` and checks it for
broken internal links and missing images and scripts. External
links are skipped so the check doesn't fail when another site is down.

- **Prettier** formats Liquid templates (via `@shopify/prettier-plugin-liquid`),
  SCSS, JavaScript, YAML, JSON and Markdown. `pages/search.json` (Liquid inside
  JSON), the fonts and the two Pygments syntax themes are left as they are.
- **Stylelint** uses `stylelint-config-standard-scss`, with media queries kept
  in the `min-width`/`max-width` form that GitHub Pages' Sass compiler accepts.
- **ESLint** uses the recommended rules, with the scripts treated as classic
  browser scripts.
