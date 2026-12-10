# Agent Instructions for subich.github.io

## Overview

Personal portfolio website hosted on GitHub Pages.
Built with Jekyll (static site generator) using the `github-pages` gem for compatibility with GitHub Pages deployment.

**Type:** Static website / Jekyll site  
**Languages:** HTML, SCSS/CSS, JavaScript, Liquid templating, YAML, Markdown  
**Runtime:** Ruby 3.4.4, Jekyll 3.10.0 (via github-pages gem)  
**Size:** Small (~50 files)

## Build Commands

**Always use `mise` to manage the local Ruby environment.**
The `.tool-versions` file specifies Ruby 3.4.4.

### Setup (run once or after cleaning vendor/)

```bash
mise install
mise exec -- bundle install
```

### Build

```bash
mise exec -- bundle exec jekyll build
```

Output goes to `_site/` directory.
Build takes ~0.2 seconds.

### Local Development Server

```bash
mise exec -- bundle exec jekyll serve
```

Serves at <http://127.0.0.1:4000/> with auto-regeneration enabled.

### Clean Build

```bash
rm -rf _site .jekyll-cache .sass-cache
mise exec -- bundle exec jekyll build
```

## Validation

1. **Build must succeed** - Run `mise exec -- bundle exec jekyll build` and verify exit code 0
2. **Check for Liquid errors** - Build output shows errors if templates have syntax issues
3. **Verify `_site/` output** - Key pages should exist: `_site/index.html`, `_site/about/index.html`, `_site/blog/index.html`
4. **Format and lint** - Run `npm install` once, then `npm run format` and `npm run lint` before committing
5. **Test the built site** - `mise exec -- npm test` builds `_site/` and runs html-proofer on it

**Note:** The warning "To use retry middleware with Faraday v2.0+,
install `faraday-retry` gem" is expected and harmless.

## Project Layout

```
├── _config.yml          # Jekyll configuration (site title, author, plugins, nav)
├── _data/               # YAML data files
│   ├── skills.yml       # Skill panels for About page
│   ├── timeline.yml     # Work history for About page
│   └── social-media.yml # Social links config
├── _includes/           # Reusable HTML partials
│   ├── about/           # About page components (skills.html, timeline.html)
│   ├── blog/            # Blog components (index.html, post-card.html, search.html)
│   ├── head.html        # <head>: theme script, Pixelify Sans font, stylesheet, site.js
│   ├── icons.svg        # Pixel-art icon sprite (<symbol id="icon-…">)
│   ├── menubar.html     # Menu bar: home icon, page links, theme toggle, clock
│   ├── footer.html      # Desktop icons for social links (social.html)
│   ├── landing.html     # Homepage content
│   └── 404.html         # Alert-box 404 page
├── _layouts/            # Page templates
│   ├── default.html     # Base layout
│   ├── page.html        # Standard page
│   └── post.html        # Blog post with metadata
├── _sass/               # SCSS partials (imported via main.scss)
│   ├── _variables.scss  # Fonts, sizes, and color/motion tokens (CSS custom properties)
│   ├── _window.scss     # Window chrome and opening animation
│   ├── _motion.scss     # Keyframes and prefers-reduced-motion handling
│   └── main.scss        # Imports all partials
├── assets/
│   ├── css/style.scss   # Entry point (imports _sass/main.scss)
│   ├── fonts/           # Pixelify Sans woff2 and its license (OFL.txt)
│   └── js/
│       ├── theme.js     # Dark/light theme (runs in <head>)
│       └── site.js      # Window zoom/collapse, clock, dithered portrait, blog filters, Banksy
├── pages/               # Site pages
│   ├── index.html       # Homepage (permalink: /)
│   ├── about.md         # About page (permalink: /about/)
│   ├── blog.html        # Blog listing with search and tag filters
│   ├── tags.html        # Redirects old /blog/tags#tag links to /blog/?tag=tag
│   └── 404.html
├── Gemfile              # Ruby dependencies (github-pages gem, html-proofer for tests)
├── package.json         # Prettier, ESLint and Stylelint, with npm scripts for each check
├── .tool-versions       # mise/asdf Ruby version (3.4.4)
└── CNAME                # Custom domain (subich.dev)
```

## Key Configuration (_config.yml)

- **Plugins:** `jemoji` (emoji support)
- **Author info:** Name, email, social handles (github, linkedin, mastodon)

The menu bar lists every page that has a `weight` in its front matter, in weight order.
A post or menu page with `external_url` links there instead (in a new tab when `open_new_tab` is true).
Pages without an `image` share `author.image` as their preview picture, when it is set.

## Adding Content

### New Page

Create in `pages/` with front matter:

```yaml
---
layout: page
title: Page Title
permalink: /url-path/
weight: 4 # menu bar order; leave out to keep the page off the menu bar
---
```

### New Data Entry

Edit YAML files in `_data/`.
Skills use `section_name` and `entries` (each with `name`).
Social links in `social-media.yml` use `url`, `label`, and `glyph` (an icon id from `_includes/icons.svg`).
Timeline uses `title`, `from`, `to`, `description`.

### Styling

**Prefer Markdown > HTML > CSS for stylistic changes:**

1. Use Markdown for formatting when possible (headings, emphasis, lists, etc.)
2. Use HTML when Markdown is insufficient (specific structure, classes, attributes)
3. Only edit CSS in `_sass/` when the desired effect cannot be accomplished in pure Markdown or HTML
4. Simplicity and maintainability should be prioritized

The design is a modern take on classic Mac System 6/7: a 1-bit palette (ink on paper) with one accent,
pinstriped windows, a menu bar, and pixel icons.
Colors and motion timings are CSS custom properties in `_variables.scss`; the dark theme swaps them under `[data-theme="dark"]`.
Animations follow the 12 principles of animation and must stay off under `prefers-reduced-motion` (see `_motion.scss`).
Each link or label appears once: the menu bar is the only navigation, the window title names the page, and social links live only as desktop icons.
The desktop is one screen tall: the window fills the space under the menu bar and its content scrolls inside it. Below 560px the layout stacks, and on screens under 460px tall the desktop scrolls instead.
Pixel icons in `_includes/icons.svg` use `currentColor` for ink and `--icon-paper` for fill.

## CI/CD

`.github/workflows/ci.yml` runs on every pull request and push to `main`:
Prettier (format check), ESLint (`assets/js`), Stylelint (`_sass`), then a Jekyll build with the
`github-pages` gem and html-proofer on `_site/` (external links skipped). See README.md for the local commands.
Stylelint keeps media queries in `min-width`/`max-width` form, since GitHub Pages compiles SCSS with an old Sass.

`.github/workflows/tag.yml` runs on every push to `main` and tags it with the next version
(`.github/scripts/next-version.sh`), counting the conventional commits since the newest `v*` tag:
a breaking change bumps major, `feat` bumps minor, and any other type bumps patch.
Tags keep the repo's style: `v` prefix with trailing `.0` parts left off (`v2`, `v2.1`, `v2.0.1`).
Commits that aren't conventional are skipped, so a merge with no conventional commit gets no tag.

Site deploys automatically via GitHub Pages when pushed to the default branch.
GitHub Pages builds Jekyll sites using the `github-pages` gem version specified in Gemfile.lock.

## Commits and Pull Requests

**Commit subjects and PR titles must follow [Conventional Commits](https://www.conventionalcommits.org/):**
`type(optional scope): summary`, for example `feat(blog): filter posts by tag` or `fix: show "fi" as two letters`.

- Types: `feat`, `fix`, `perf`, `refactor`, `style`, `docs`, `test`, `build`, `ci`, `chore`, `revert`
- Mark a breaking change with `!` after the type in the PR title (`feat!: drop old URLs`).
  Squash commit messages are left blank, so a `BREAKING CHANGE:` footer in the PR body never reaches `main`.
- The repo only allows squash merges, so the **PR title becomes the commit subject on `main`** that the tagging workflow reads.
  Give every PR a conventional title, and update it if the change's type shifts during review.
  `.github/workflows/pr-title.yml` fails any PR whose title isn't conventional, and reruns when the title is edited.

## Dependencies

- No CSS or JS frameworks; plain SCSS and vanilla JavaScript
- Pixelify Sans, hosted in `assets/fonts/` (one variable woff2, Latin subset, SIL Open Font License in `assets/fonts/OFL.txt`)
- Prefer what Jekyll and the browser already provide (`site.tags`, `where_exp`, the Web Animations API, `Intl`)

## Trust These Instructions

These instructions are accurate and verified.
Only search the codebase if information here is incomplete or found to be incorrect during execution.

If these instructions are found to be inaccurate,
update them to reflect the correct information.
