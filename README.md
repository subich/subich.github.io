# subich.dev

Stefan Subich's personal site, built with Jekyll and hosted on GitHub Pages.

## Run it locally

You need [mise](https://mise.jdx.dev/) and Node. Then:

```bash
make install  # Ruby from .tool-versions, the gems, and the npm tools
make serve
```

The site is then at <http://127.0.0.1:4000/>. Run `make` to list every target.

## Checks

Every pull request and every push to `main` runs the CI workflow in
`.github/workflows/ci.yml`, which calls the same `make` targets. Run them
locally before you push:

```bash
make format        # rewrite files in the house style (Prettier)
make format-check  # fail if anything needs formatting
make lint          # ESLint for assets/js, Stylelint for the SCSS
make test          # Jekyll build with the github-pages gem, then html-proofer
make check         # all of the checks above except format
```

`make test` builds `_site/` and checks it for broken internal links and
missing images and scripts. External links are skipped so the check doesn't
fail when another site is down.

- **Prettier** formats Liquid templates (via `@shopify/prettier-plugin-liquid`),
  SCSS, JavaScript, YAML, JSON and Markdown. The fonts and the two Pygments
  syntax themes are left as they are.
- **Stylelint** uses `stylelint-config-standard-scss`, with media queries kept
  in the `min-width`/`max-width` form that GitHub Pages' Sass compiler accepts.
- **ESLint** uses the recommended rules, with the scripts treated as classic
  browser scripts.
