#!/usr/bin/env bash
set -euo pipefail
base=v$(node -p 'require("./frontend/src/standalone.json").upstreamBase')
latest=${1:?Pass the official release tag}
for tag in "$base" "$latest"; do
  [[ $tag =~ ^v[0-9]+[.][0-9]+[.][0-9]+$ ]] || exit 2
done
git fetch --quiet --no-tags https://github.com/Wei-Shaw/sub2api.git "+refs/tags/$base:refs/standalone/base" "+refs/tags/$latest:refs/standalone/latest"
from=refs/standalone/base
to=refs/standalone/latest
git merge-base --is-ancestor "$from" "$to"
count() { git diff --name-only "$from" "$to" -- "$@" | wc -l; }
{
  echo "## [Wei-Shaw/sub2api $base → $latest](https://github.com/Wei-Shaw/sub2api/compare/$base...$latest)"
  echo "- Frontend files changed: $(count frontend)"
  echo "- API clients, types, server routes and handlers: $(count frontend/src/api frontend/src/types backend/internal/server backend/internal/handler)"
  echo "- Database migrations: $(count backend/migrations)"
  if git merge-tree --write-tree --quiet HEAD "$to"; then
    echo '- No Git conflicts detected. Runtime compatibility still needs testing.'
  else
    status=$?
    [[ $status == 1 ]] || exit "$status"
    echo '- Git conflicts detected. Review before merging.'
  fi
} | tee upstream-report.txt
git diff --name-status "$from" "$to" >> upstream-report.txt
