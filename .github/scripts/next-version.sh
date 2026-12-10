#!/usr/bin/env bash
# Prints the next version tag for HEAD, worked out from the conventional
# commits since the newest version tag that HEAD contains.
#
#   type!: or a BREAKING CHANGE footer  -> major  (v2.2   -> v3)
#   feat:                               -> minor  (v2.2   -> v2.3)
#   any other conventional type         -> patch  (v2.2   -> v2.2.1)
#   subject that isn't conventional     -> ignored
#
# Tags follow the repo's style: v prefix, trailing .0 parts left off
# (v2, v2.1, v2.0.1). Prints nothing when HEAD is already tagged or when no
# commit since the last tag calls for a new version.
#
# next-version.sh --check-title "TITLE" only checks that TITLE is a
# conventional subject, exiting 1 when it isn't (used on PR titles).
set -euo pipefail

types='feat|fix|perf|refactor|style|docs|test|build|ci|chore|revert'
conventional="^(${types})(\([^)]*\))?(!)?: "
breaking='^BREAKING[ -]CHANGE: '

if [[ ${1:-} == --check-title ]]; then
  title=${2:-}
  if [[ $title =~ ${conventional}[^[:space:]] ]]; then
    echo "Conventional title: $title"
    exit 0
  fi
  echo "::error title=PR title isn't conventional::Use 'type: summary' or 'type(scope): summary' with one of: ${types//|/, }. Add ! after the type for a breaking change. Got: $title"
  exit 1
fi

# v2 -> 2.0.0, v2.1 -> 2.1.0, v2.0.1 -> 2.0.1
normalize() {
  local major minor patch
  IFS=. read -r major minor patch <<<"${1#v}"
  echo "${major}.${minor:-0}.${patch:-0}"
}

# 2.0.0 -> v2, 2.1.0 -> v2.1, 2.0.1 -> v2.0.1
format() {
  local major minor patch
  IFS=. read -r major minor patch <<<"$1"
  if [[ $patch != 0 ]]; then
    echo "v${major}.${minor}.${patch}"
  elif [[ $minor != 0 ]]; then
    echo "v${major}.${minor}"
  else
    echo "v${major}"
  fi
}

version_tags() {
  git tag --list "$@" | grep -E '^v[0-9]+(\.[0-9]+){0,2}$' || true
}

if [[ -n $(version_tags --points-at HEAD) ]]; then
  echo "HEAD is already tagged $(version_tags --points-at HEAD | head -n1)" >&2
  exit 0
fi

latest_tag=$(
  version_tags --merged HEAD |
    while read -r tag; do echo "$(normalize "$tag") $tag"; done |
    sort -V | tail -n1 | cut -d' ' -f2
)
if [[ -n $latest_tag ]]; then
  range="${latest_tag}..HEAD"
  current=$(normalize "$latest_tag")
else
  range=HEAD
  current=0.0.0
fi
echo "Last version: ${latest_tag:-none}" >&2

# 0 = no release, 1 = patch, 2 = minor, 3 = major
bump=0
while IFS= read -r -d '' message; do
  subject=${message%%$'\n'*}
  if [[ $subject =~ $conventional ]]; then
    if [[ -n ${BASH_REMATCH[3]} ]] || grep -qE "$breaking" <<<"$message"; then
      level=3
    elif [[ ${BASH_REMATCH[1]} == feat ]]; then
      level=2
    else
      level=1
    fi
    echo "  [$level] $subject" >&2
    ((level > bump)) && bump=$level
  else
    echo "  [skip] $subject" >&2
  fi
done < <(git log -z --no-merges --format=%B "$range")

if ((bump == 0)); then
  echo "No conventional commits since ${latest_tag:-the start}, so no new version" >&2
  exit 0
fi

IFS=. read -r major minor patch <<<"$current"
case $bump in
  3) next="$((major + 1)).0.0" ;;
  2) next="${major}.$((minor + 1)).0" ;;
  1) next="${major}.${minor}.$((patch + 1))" ;;
esac
format "$next"
