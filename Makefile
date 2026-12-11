# The one place the site's build, test, format and lint commands live.
# Local runs and CI (.github/workflows/ci.yml) both call these targets.

# Ruby commands run through mise so they use the version in .tool-versions.
# CI gets Ruby from ruby/setup-ruby instead and runs `make test RUBY=`.
RUBY ?= mise exec --

.DEFAULT_GOAL := help
.PHONY: help install serve build clean format format-check lint test check

help: ## List the targets
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk -F ':.*## ' '{printf "  %-13s %s\n", $$1, $$2}'

install: ## Install Ruby, the gems and the npm tools
	mise install
	$(RUBY) bundle install
	npm install

serve: ## Serve the site at http://127.0.0.1:4000/ with auto-regeneration
	$(RUBY) bundle exec jekyll serve

build: ## Build the site into _site/
	$(RUBY) bundle exec jekyll build

clean: ## Remove build output and caches
	rm -rf _site .jekyll-cache .sass-cache .jekyll-metadata

format: ## Rewrite files in the house style (Prettier)
	npm run format

format-check: ## Fail if anything needs formatting, as CI does
	npm run format:check

lint: ## Lint the JavaScript (ESLint) and SCSS (Stylelint)
	npm run lint

# External links are skipped so the check doesn't fail when another site is down.
test: build ## Build the site, then check it with html-proofer
	$(RUBY) bundle exec htmlproofer ./_site --disable-external

check: format-check lint test ## Run every CI check
